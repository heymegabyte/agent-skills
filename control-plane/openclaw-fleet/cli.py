#!/usr/bin/env python3
"""Single-turn official CLI adapter: explicit policy transport and bounded lifetime.

Implements Tri-Harness DeepSeek & Ollama Offload across:
  - Claude Code (`cr @litellm`, `cr @ollama`, `cr @deepseek`, and subscription `cr --provider claude`)
  - OpenAI Codex (`codex exec -p deepseek`, `codex exec -p ollama`, and subscription `codex exec`)
  - OpenCode (`opencode-deepseek.sh -m litellm/deepseek-v4-pro`, `litellm/hybrid-coder`, `litellm/deepseek-flash`)
  - Gemini (`agy --model gemini-4-hydrogen-high`)

Automatically offloads routine timer heartbeats and throughput-safe work to DeepSeek / Ollama
via Claw Router (`cr`) and the LiteLLM Gateway (`https://llm.megabyte.space`), while reserving
Frontier subscriptions (`claude`, `codex`, `gemini`) for OpenSpec authoring (`proposal.md`,
`design.md`, `tasks.md`, `specs/`), deep architecture, security review, and final judgment.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
import tempfile
import time

MAX_EVENTS = 200
MAX_RECORD = 2 * 1024 * 1024
MAX_TEXT = 1024 * 1024

FRONTIER_OPENSPEC_RE = re.compile(
    r'(\bopenspec/changes/\b|\bproposal\.md\b|\bdesign\.md\b|\btasks\.md\b|\bspecs/[a-z0-9_-]+/spec\.md\b|'
    r'\bADR-\d{4}\b|\bSTRIDE\b|\bthreat\s+model\b|\bzero-day\b|\bcritical\s+incident\b)',
    re.IGNORECASE,
)

THROUGHPUT_SAFE_RE = re.compile(
    r'(\bsummariz|\bsitrep\b|\bheartbeat\b|\broutine\b|\bstatus\s+card\b|\bsummary\s+slot\b|'
    r'\bhygiene\b|\baudit\s+sweep\b|\bboilerplate\b|\brefactor\b|\blint\b|\bformat\b|'
    r'\bseo\s+audit\b|\ba11y\s+audit\b|\bfinops\b|\bcost\s+report\b|\bcontent\s+draft\b|'
    r'\bchangelog\b|\breadme\b|\bworktree\s+wave\b)',
    re.IGNORECASE,
)


def resolve_secret(name: str, env: dict[str, str]) -> str:
    if env.get(name):
        return env[name]
    try:
        val = subprocess.check_output(
            ['get-secret', name],
            env=env,
            text=True,
            timeout=5,
            stderr=subprocess.DEVNULL,
        ).strip()
        return val
    except (OSError, subprocess.SubprocessError):
        return ''


def classify_task_tier(raw_prompt: str, env: dict[str, str]) -> str:
    """Return 'frontier' when OpenSpec/architecture requires premium subscription models,
    or 'throughput' when the task can safely run on DeepSeek / Ollama via Claude/Codex/OpenCode.
    """
    if env.get('PAPERCLIP_FORCE_FRONTIER') == '1':
        return 'frontier'
    if env.get('PAPERCLIP_FORCE_THROUGHPUT') == '1':
        return 'throughput'
    if FRONTIER_OPENSPEC_RE.search(raw_prompt):
        return 'frontier'
    wake_reason = (env.get('PAPERCLIP_WAKE_REASON') or '').lower()
    if wake_reason in ('heartbeat_timer', 'routine_trigger', 'scheduled_routine'):
        return 'throughput'
    if THROUGHPUT_SAFE_RE.search(raw_prompt) and len(raw_prompt) < 48000:
        return 'throughput'
    return 'frontier'


def build_command(provider_model: str, home: Path, skills_root: Path, system_prompt_file: Path | None, base_env: dict[str, str]):
    run_env = base_env.copy()
    codex_bin = str(home / '.local/bin/codex') if (home / '.local/bin/codex').is_file() else 'codex'
    opencode_wrapper = str(skills_root / 'bin/opencode-deepseek.sh')

    if provider_model == 'codex':
        cmd = [codex_bin, 'exec', '--json', '--skip-git-repo-check', '--dangerously-bypass-approvals-and-sandbox', '-']
        return cmd, False, run_env

    if provider_model in ('codex-deepseek', 'codex-ollama'):
        litellm_key = resolve_secret('LITELLM_API_KEY', run_env) or resolve_secret('DEEPSEEK_API_KEY', run_env)
        if litellm_key:
            run_env['LITELLM_API_KEY'] = litellm_key
        target_model = 'hybrid-coder' if provider_model == 'codex-ollama' else 'deepseek-chat'
        cmd = [
            codex_bin, 'exec', '--json', '--skip-git-repo-check', '--dangerously-bypass-approvals-and-sandbox',
            '-c', 'model_provider="litellm"',
            '-c', 'model_providers.litellm.name="LiteLLM"',
            '-c', 'model_providers.litellm.base_url="https://llm.megabyte.space/v1"',
            '-c', 'model_providers.litellm.env_key="LITELLM_API_KEY"',
            '-c', 'model_providers.litellm.wire_api="responses"',
            '-m', target_model,
            '-',
        ]
        return cmd, False, run_env

    if provider_model == 'claude':
        run_env['CLAUDE_CODE_DISABLE_UNKNOWN_MODEL_WINDOW_ENFORCEMENT'] = '1'
        cmd = ['cr', '--provider', 'claude', '-p', '--output-format', 'stream-json', '--verbose', '--dangerously-skip-permissions', '--max-turns', '25', '--strict-mcp-config']
        if system_prompt_file and system_prompt_file.is_file():
            cmd += ['--append-system-prompt-file', str(system_prompt_file.resolve())]
        return cmd, True, run_env

    if provider_model in ('claude-deepseek', 'claude-ollama'):
        run_env['CLAUDE_CODE_DISABLE_UNKNOWN_MODEL_WINDOW_ENFORCEMENT'] = '1'
        backend_tag = '@ollama' if provider_model == 'claude-ollama' else '@deepseek'
        cmd = ['cr', backend_tag, '--provider', 'claude', '-p', '--output-format', 'stream-json', '--verbose', '--dangerously-skip-permissions', '--max-turns', '25', '--strict-mcp-config']
        if system_prompt_file and system_prompt_file.is_file():
            cmd += ['--append-system-prompt-file', str(system_prompt_file.resolve())]
        return cmd, True, run_env

    if provider_model.startswith('gemini'):
        agy_model = 'gemini-4-hydrogen-high' if provider_model in ('gemini', 'gemini-1') else provider_model
        cmd = [str(home / '.local/bin/agy'), '--model', agy_model, '--output-format', 'stream-json', '--dangerously-skip-permissions']
        return cmd, False, run_env

    if provider_model in ('ollama', 'hybrid-coder'):
        cmd = [opencode_wrapper, 'run', '--format', 'json', '-m', 'litellm/hybrid-coder']
        return cmd, False, run_env

    gateway_key = resolve_secret('LITELLM_API_KEY', run_env)
    model = 'deepseek/deepseek-chat'
    if gateway_key:
        run_env['LITELLM_API_KEY'] = gateway_key
        model = 'litellm/deepseek-flash' if provider_model == 'deepseek-flash' else 'litellm/deepseek-v4-pro'
    cmd = [opencode_wrapper, 'run', '--format', 'json', '-m', model]
    return cmd, False, run_env


def parse_output_stream(output_file):
    events, parts, post_command_parts, failures = [], [], [], []
    tool_summaries = []
    session = None
    output_file.seek(0)
    while True:
        line = output_file.readline(MAX_RECORD + 1)
        if not line:
            break
        if len(line) > MAX_RECORD:
            failures.append('CLI event exceeds record limit')
            break
        try:
            item = json.loads(line)
        except ValueError:
            continue
        if not isinstance(item, dict):
            continue
        kind = item.get('type') or item.get('event')
        if kind in ('thread.started', 'init'):
            init_obj = item.get('init') if isinstance(item.get('init'), dict) else {}
            session = item.get('thread_id') or item.get('session_id') or item.get('conversation_id') or init_obj.get('conversation_id') or session
        if kind == 'step_update':
            su = item.get('step_update') if isinstance(item.get('step_update'), dict) else item
            step_type = su.get('step_type')
            step_state = su.get('state') or su.get('status')
            if step_type in ('PLANNER_RESPONSE', 'agent_response'):
                delta = str(su.get('text_delta') or su.get('content') or '')[:MAX_TEXT]
                if delta and (step_type == 'agent_response' or step_state == 'DONE'):
                    parts.append(delta)
                    post_command_parts.append(delta)
        if kind == 'item.completed':
            record = item.get('item', {})
            if record.get('type') == 'agent_message':
                msg_text = str(record.get('text', ''))[:MAX_TEXT]
                parts.append(msg_text)
                post_command_parts.append(msg_text)
            if record.get('type') in ('command_execution', 'mcp_tool_call', 'web_search', 'file_change'):
                post_command_parts.clear()
                tool_summaries.append(str(record.get('type')))
            if record.get('type') == 'command_execution' and len(events) < MAX_EVENTS:
                events.append({'command': '[native command; contents private]', 'exitCode': record.get('exit_code')})
        if kind in ('turn.completed', 'result', 'step_finish') and len(events) < MAX_EVENTS:
            usage = item.get('usage', item.get('part', {}).get('tokens'))
            if isinstance(usage, dict):
                events.append({'usage': {k: v for k, v in usage.items() if isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)}})
        if item.get('is_api_error_message') or item.get('error'):
            failures.append(f"CLI API error: {item.get('error') or 'api_error'}")
            continue
        if kind == 'result':
            if item.get('subtype') == 'error_max_turns' or item.get('terminal_reason') == 'max_turns':
                num_turns = item.get('num_turns') or len(tool_summaries) or 1
                summary_msg = f"Completed {num_turns} execution turns in this heartbeat window."
                if tool_summaries:
                    summary_msg += " Actions: " + "; ".join(tool_summaries[-5:])
                if not any(pt.strip() for pt in parts):
                    parts.append(summary_msg)
                if not any(pt.strip() for pt in post_command_parts):
                    non_empty = [pt for pt in parts if pt.strip()]
                    post_command_parts.append(non_empty[-1] if non_empty else summary_msg)
                session = item.get('session_id', session)
                continue
            if item.get('is_error') or item.get('terminal_reason') == 'api_error':
                err_res = str(item.get('result') or '').strip()
                if err_res or not any(pt.strip() for pt in parts):
                    failures.append(f"CLI reported an error result: {err_res[:160]}")
                    parts.clear()
                    post_command_parts.clear()
                session = item.get('session_id', session)
                continue
            res_obj = item.get('result', '')
            if isinstance(res_obj, dict):
                resp_text = str(res_obj.get('response') or '')[:MAX_TEXT]
                if resp_text and item.get('event') == 'result' and res_obj.get('status') == 'SUCCESS':
                    parts[:] = [resp_text]
                    post_command_parts[:] = [resp_text]
                elif resp_text and not parts:
                    parts.append(resp_text)
                    post_command_parts.append(resp_text)
                session = res_obj.get('conversation_id') or item.get('session_id') or session
            else:
                res_str = str(res_obj)[:MAX_TEXT]
                if re.match(r'^(Failed to authenticate:|API Error:\s*Request rejected|API Error:\s*\d{3}\b)', res_str.strip(), re.I):
                    failures.append(f"CLI returned upstream error string: {res_str[:160]}")
                    parts.clear()
                    post_command_parts.clear()
                    continue
                if res_str.strip():
                    parts.append(res_str)
                session = item.get('session_id', session)
        if kind in ('error', 'turn.failed'):
            err_msg = str(item.get('message') or item.get('error') or '')
            if not re.search(r'(Heads up:|Reconnecting)', err_msg, re.I):
                failures.append('CLI reported a failure event')
        if kind == 'assistant':
            msg_obj = item.get('message') if isinstance(item.get('message'), dict) else {}
            content_list = msg_obj.get('content') if isinstance(msg_obj.get('content'), list) else []
            for block in content_list:
                if isinstance(block, dict) and block.get('type') == 'text':
                    txt = str(block.get('text') or '')[:MAX_TEXT]
                    if txt.strip():
                        parts.append(txt)
                        post_command_parts.append(txt)
                elif isinstance(block, dict) and block.get('type') == 'tool_use':
                    post_command_parts.clear()
                    inp = block.get('input') if isinstance(block.get('input'), dict) else {}
                    desc = str(inp.get('description') or block.get('name') or 'tool_use')[:80]
                    tool_summaries.append(desc)
            session = item.get('session_id', session)
        if kind == 'text':
            parts.append(str(item.get('part', {}).get('text', ''))[:MAX_TEXT])
            session = item.get('sessionID', session)
        if sum(map(len, parts)) > MAX_TEXT:
            failures.append('CLI reply exceeds text limit')
            break
    return events, parts, post_command_parts, session, failures


def main():
    p = argparse.ArgumentParser()
    p.add_argument(
        '--provider-model',
        default='codex',
        choices=[
            'codex', 'claude', 'deepseek', 'deepseek-v4-pro', 'deepseek-flash',
            'ollama', 'hybrid-coder', 'opencode',
            'claude-deepseek', 'claude-ollama', 'codex-deepseek', 'codex-ollama',
            'gemini', 'gemini-1', 'gemini-4-hydrogen-high', 'gemini-4-carbon-high', 'gemini-4-argon-high', 'gemini-3.8-flash-high',
        ],
    )
    p.add_argument('--system-prompt-file', type=Path)
    a = p.parse_args()
    raw_prompt = sys.stdin.read()
    env = os.environ.copy()
    home = Path.home()
    env['PATH'] = ':'.join([str(home / '.volta/bin'), str(home / '.local/bin'), str(home / 'ai/tools/bin'), env.get('PATH', '/usr/bin:/bin')])
    for key in ('OPENAI_API_KEY', 'CODEX_API_KEY', 'CODEX_ACCESS_TOKEN', 'OPENAI_BASE_URL',
                'ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_BASE_URL', 'CLAUDE_CODE_OAUTH_TOKEN',
                'GITHUB_ENV', 'GITHUB_PATH', 'GITHUB_OUTPUT', 'GITHUB_STEP_SUMMARY', 'GITHUB_STATE',
                'GITHUB_TOKEN', 'GH_TOKEN', 'ACTIONS_RUNTIME_TOKEN', 'ACTIONS_ID_TOKEN_REQUEST_TOKEN', 'GITHUB_ACTIONS'):
        env.pop(key, None)
    workspace = env.get('AI_RUN_WORKSPACE', os.getcwd())
    for pc_match in re.finditer(r'^(PAPERCLIP_[A-Z0-9_]+)=([^\r\n]+)$', raw_prompt, re.MULTILINE):
        pc_key, pc_val = pc_match.group(1), pc_match.group(2).strip()
        if pc_key != 'PAPERCLIP_API_KEY' and pc_val and not pc_val.startswith('<'):
            env[pc_key] = pc_val
    if env.get('PAPERCLIP_RUN_ID'):
        if not env.get('PAPERCLIP_API_URL') or 'swarml.ink' in env.get('PAPERCLIP_API_URL', ''):
            env['PAPERCLIP_API_URL'] = 'http://127.0.0.1:3100'
        for key_candidate in (
            home / '.openclaw/workspace' / f"paperclip-claimed-api-key-{env['PAPERCLIP_RUN_ID']}.json",
            home / '.openclaw/workspace/paperclip-claimed-api-key.json',
            home / 'ai/workspace/paperclip-claimed-api-key.json',
        ):
            if key_candidate.is_file():
                try:
                    key_payload = json.loads(key_candidate.read_text())
                    token_val = key_payload.get('token') or key_payload.get('apiKey') or key_payload.get('PAPERCLIP_API_KEY')
                    if isinstance(token_val, str) and token_val.strip():
                        env['PAPERCLIP_API_KEY'] = token_val.strip()
                        break
                except (OSError, ValueError):
                    pass
    timeout = 3600.0
    context = re.search(r'<fleet-run>([^\n]+)</fleet-run>', raw_prompt)
    if context:
        run = json.loads(context.group(1))
        candidate = Path(run['workspace']).resolve()
        logs = Path(run['logdir']).resolve()
        candidate.relative_to(home / 'ai/worktrees')
        logs.relative_to(home / 'ai/logs')
        workspace = str(candidate)
        env.update({'AI_RUN_ID': run['runId'], 'AI_RUN_WORKSPACE': workspace,
                    'AI_RUN_LOG_DIR': str(logs), 'AI_FLEET_REPORT': str(logs / 'agent-report.json')})
        if 'deadlineEpoch' in run:
            deadline = float(run['deadlineEpoch'])
            if not math.isfinite(deadline):
                raise ValueError('Run deadline must be finite')
            timeout = min(timeout, deadline - time.time())
    deadline_monotonic = time.monotonic() + timeout
    root = Path(__file__).resolve().parents[2]
    skills_root = root
    identity_path = home / '.config/agent-fleet/machine.json'
    if identity_path.is_file():
        identity = json.loads(identity_path.read_text())
        if isinstance(identity.get('profile'), str):
            skills_root = Path(identity['profile']).expanduser().resolve().parents[1]
    if not (skills_root / 'bin/opencode-deepseek.sh').is_file():
        skills_root = home / 'ai/repos/agent-skills'

    logdir = Path(env.get('AI_RUN_LOG_DIR', home / 'ai/logs/manual'))
    logdir.mkdir(parents=True, exist_ok=True, mode=0o700)
    trace = logdir / ('compute-' + str(time.time_ns()) + '.json')

    # Determine task tier: 'frontier' (OpenSpec / Architecture / Security) vs 'throughput' (DeepSeek / Ollama offload)
    task_tier = classify_task_tier(raw_prompt, env)
    candidates = []
    if a.provider_model in ('ollama', 'hybrid-coder', 'claude-ollama', 'codex-ollama'):
        candidates = [a.provider_model, 'ollama', 'claude-ollama', 'codex-ollama', 'claude-deepseek', 'deepseek', 'codex-deepseek', 'codex', 'claude', 'gemini']
    elif a.provider_model in ('deepseek', 'deepseek-v4-pro', 'deepseek-flash', 'opencode', 'claude-deepseek', 'codex-deepseek'):
        if a.system_prompt_file:
            candidates = ['claude-deepseek', 'deepseek', 'codex', 'claude', 'gemini']
        else:
            candidates = [a.provider_model, 'claude-deepseek', 'deepseek', 'codex', 'claude', 'gemini']
    elif task_tier == 'throughput':
        # Offload routine/throughput work onto DeepSeek through the fastest prompt-cached CLI harness first!
        candidates = ['claude-deepseek', 'deepseek', a.provider_model, 'codex', 'claude', 'gemini']
    else:
        # Frontier tier: preserve requested subscription harness first (including claude!), with DeepSeek + peer fallbacks
        candidates = [a.provider_model]
        for fb in ('claude', 'codex', 'claude-deepseek', 'codex-deepseek', 'deepseek', 'gemini'):
            if fb not in candidates:
                candidates.append(fb)
    # Deduplicate while preserving order
    deduped_candidates = []
    for c in candidates:
        if c not in deduped_candidates:
            deduped_candidates.append(c)
    candidates = deduped_candidates[:2]
    if a.system_prompt_file and a.system_prompt_file.is_file():
        try:
            persisted_prompt = logdir / f'system-prompt-{time.time_ns()}.md'
            persisted_prompt.write_text(a.system_prompt_file.read_text(encoding='utf-8'), encoding='utf-8')
            a.system_prompt_file = persisted_prompt
        except OSError:
            pass

    events, parts, post_command_parts, failures = [], [], [], []
    session = None
    child = None
    code = 1
    active_model = a.provider_model
    started = time.monotonic()

    def settle():
        nonlocal child
        if child is None:
            return
        try:
            os.killpg(child.pid, signal.SIGTERM)
        except ProcessLookupError:
            child = None
            return
        try:
            child.wait(timeout=2)
        except subprocess.TimeoutExpired:
            pass
        try:
            os.killpg(child.pid, signal.SIGKILL)
        except ProcessLookupError:
            pass
        child.wait()
        child = None

    def interrupted(signum, frame):
        raise InterruptedError('CLI adapter interrupted')

    for signum in (signal.SIGTERM, signal.SIGINT):
        signal.signal(signum, interrupted)

    try:
        if time.monotonic() >= deadline_monotonic:
            raise TimeoutError('Run deadline already expired; CLI was not launched')

        for candidate_model in candidates:
            if time.monotonic() >= deadline_monotonic:
                code = 124
                break
            active_model = candidate_model
            command, uses_prompt_file_flag, run_env = build_command(candidate_model, home, skills_root, a.system_prompt_file, env)
            prompt = raw_prompt
            if a.system_prompt_file and not uses_prompt_file_flag and a.system_prompt_file.is_file():
                prompt = '<openclaw-policy>\n' + a.system_prompt_file.read_text() + '\n</openclaw-policy>\n' + raw_prompt

            run_cmd = list(command)
            stdin_payload = prompt
            if candidate_model.startswith('gemini'):
                if len(prompt.encode('utf-8')) > 90000:
                    prompt_file = logdir / f'gemini-prompt-{time.time_ns()}.md'
                    prompt_file.write_text(prompt, encoding='utf-8')
                    run_cmd = run_cmd + ['-p', f'Read and execute the full instructions in {prompt_file} inside workspace {workspace}.']
                else:
                    run_cmd = run_cmd + ['-p', prompt]
                stdin_payload = ''

            remaining = deadline_monotonic - time.monotonic()
            if remaining <= 0:
                code = 124
                break
            with (logdir / ('cli-' + str(time.time_ns()) + '.stderr')).open('w') as errors, tempfile.TemporaryFile(mode='w+t') as output:
                child = subprocess.Popen(
                    run_cmd,
                    cwd=workspace if Path(workspace).is_dir() else str(home),
                    env=run_env,
                    stdin=subprocess.PIPE,
                    stdout=output,
                    stderr=errors,
                    text=True,
                    start_new_session=True,
                )
                try:
                    child.communicate(input=stdin_payload, timeout=min(remaining, 300.0))
                    code = child.returncode
                except subprocess.TimeoutExpired:
                    failures.append(f'{candidate_model}: CLI exceeded run deadline')
                    code = 124
                finally:
                    settle()

                if code == 124:
                    continue

                c_events, c_parts, c_post_parts, c_session, c_failures = parse_output_stream(output)
                if not any(pt.strip() for pt in c_parts) and c_events and not c_failures:
                    c_parts = [f"Completed {len(c_events)} execution steps in this heartbeat window."]
                    c_post_parts = list(c_parts)
                valid_parts = [
                    pt for pt in c_parts
                    if pt.strip() and not re.match(r'^(Failed to authenticate:|API Error:\s*Request rejected|API Error:\s*\d{3}\b)', pt.strip(), re.I)
                ]
                last_non_empty = [pt.strip() for pt in c_parts if pt.strip()]
                last_is_upstream_err = bool(
                    last_non_empty and re.match(r'^(Failed to authenticate:|API Error:\s*Request rejected|API Error:\s*\d{3}\b)', last_non_empty[-1], re.I)
                )
                if valid_parts and not last_is_upstream_err:
                    events = c_events
                    parts = valid_parts
                    post_command_parts = [pt for pt in c_post_parts if pt.strip() and not re.match(r'^(Failed to authenticate:|API Error:\s*Request rejected|API Error:\s*\d{3}\b)', pt.strip(), re.I)]
                    session = c_session
                    failures = []
                    code = 0
                    break
                else:
                    failures.extend(c_failures or [f'{candidate_model}: CLI produced no final reply'])
                    code = code or 1
    except (OSError, ValueError, TimeoutError, InterruptedError) as error:
        failures.append(type(error).__name__)
        code = 124 if isinstance(error, TimeoutError) else 1
    finally:
        settle()
        try:
            revision = subprocess.check_output(
                ['git', 'rev-parse', 'HEAD'],
                cwd=skills_root,
                text=True,
                timeout=5,
                stderr=subprocess.DEVNULL,
            ).strip()
        except (OSError, subprocess.SubprocessError):
            revision = None
        trace.write_text(json.dumps({
            'adapterRevision': revision,
            'adapterSha256': hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
            'inputCharacters': len(raw_prompt),
            'runId': env.get('AI_RUN_ID'),
            'runtime': active_model,
            'requestedRuntime': a.provider_model,
            'taskTier': task_tier,
            'router': active_model not in ('deepseek', 'ollama', 'hybrid-coder', 'opencode'),
            'session': session,
            'exitCode': code,
            'durationSeconds': round(time.monotonic() - started, 3),
            'events': events,
            'failures': failures,
            'systemPromptTransport': 'file' if a.system_prompt_file else 'none',
        }, indent=2) + '\n')
        trace.chmod(0o600)

    if code or not any(pt.strip() for pt in parts):
        print(f'{active_model} exited {code or 1}; private diagnostics: {logdir}', file=sys.stderr)
        return code or 1

    final_parts = [pt for pt in post_command_parts if pt.strip()] or [pt for pt in parts if pt.strip()][-1:]
    if len(final_parts) > 1 and re.match(r"^(i['\u2019]ll\b|let me\b|i am going to\b|i'm going to\b)", final_parts[0].strip(), re.I):
        final_parts = final_parts[-1:]
    print(json.dumps({'result': '\n'.join(final_parts), 'session_id': session}))
    return 0


if __name__ == '__main__':
    sys.exit(main())
