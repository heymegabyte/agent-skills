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
import io
import json
import math
import os
import re
import selectors
import signal
import subprocess
import sys
import time
from pathlib import Path

MAX_EVENTS = 200
MAX_RECORD = 2 * 1024 * 1024
MAX_TEXT = 1024 * 1024
MAX_STDOUT = 16 * 1024 * 1024
MAX_STDERR = 1024 * 1024
MAX_RECORDS = 100_000

FRONTIER_OPENSPEC_RE = re.compile(
    r"(\bopenspec/changes/\b|\bproposal\.md\b|\bdesign\.md\b|\btasks\.md\b|\bspecs/[a-z0-9_-]+/spec\.md\b|"
    r"\bADR-\d{4}\b|\bSTRIDE\b|\bthreat\s+model\b|\bzero-day\b|\bcritical\s+incident\b)",
    re.IGNORECASE,
)

THROUGHPUT_SAFE_RE = re.compile(
    r"(\bsummariz|\bsitrep\b|\bheartbeat\b|\broutine\b|\bstatus\s+card\b|\bsummary\s+slot\b|"
    r"\bhygiene\b|\baudit\s+sweep\b|\bboilerplate\b|\brefactor\b|\blint\b|\bformat\b|"
    r"\bseo\s+audit\b|\ba11y\s+audit\b|\bfinops\b|\bcost\s+report\b|\bcontent\s+draft\b|"
    r"\bchangelog\b|\breadme\b|\bworktree\s+wave\b)",
    re.IGNORECASE,
)


def resolve_secret(name: str, env: dict[str, str]) -> str:
    if env.get(name):
        return env[name]
    try:
        val = subprocess.check_output(
            ["get-secret", name],
            env=env,
            text=True,
            timeout=5,
            stderr=subprocess.DEVNULL,
        ).strip()
        return val
    except (OSError, subprocess.SubprocessError):
        return ""


def classify_task_tier(raw_prompt: str, env: dict[str, str]) -> str:
    """Return 'frontier' when OpenSpec/architecture requires premium subscription models,
    or 'throughput' when the task can safely run on DeepSeek / Ollama via Claude/Codex/OpenCode.
    """
    if env.get("PAPERCLIP_FORCE_FRONTIER") == "1" or FRONTIER_OPENSPEC_RE.search(raw_prompt):
        return "frontier"
    if env.get("PAPERCLIP_FORCE_THROUGHPUT") == "1":
        return "throughput"
    wake_reason = (env.get("PAPERCLIP_WAKE_REASON") or "").lower()
    if wake_reason in ("heartbeat_timer", "routine_trigger", "scheduled_routine"):
        return "throughput"
    if THROUGHPUT_SAFE_RE.search(raw_prompt) and len(raw_prompt) < 48000:
        return "throughput"
    return "frontier"


def build_command(
    provider_model: str, home: Path, skills_root: Path, system_prompt_file: Path | None, base_env: dict[str, str]
):
    run_env = base_env.copy()
    codex_bin = str(home / ".local/bin/codex") if (home / ".local/bin/codex").is_file() else "codex"
    opencode_wrapper = str(skills_root / "bin/opencode-deepseek.sh")

    if provider_model == "codex":
        cmd = [codex_bin, "exec", "--json", "--skip-git-repo-check", "--dangerously-bypass-approvals-and-sandbox", "-"]
        return cmd, False, run_env

    if provider_model in ("codex-deepseek", "codex-ollama"):
        litellm_key = resolve_secret("LITELLM_API_KEY", run_env)
        if litellm_key:
            run_env["LITELLM_API_KEY"] = litellm_key
        target_model = "hybrid-coder" if provider_model == "codex-ollama" else "deepseek-chat"
        cmd = [
            codex_bin,
            "exec",
            "--json",
            "--skip-git-repo-check",
            "--dangerously-bypass-approvals-and-sandbox",
            "-c",
            'model_provider="litellm"',
            "-c",
            'model_providers.litellm.name="LiteLLM"',
            "-c",
            'model_providers.litellm.base_url="https://llm.megabyte.space/v1"',
            "-c",
            'model_providers.litellm.env_key="LITELLM_API_KEY"',
            "-c",
            'model_providers.litellm.wire_api="responses"',
            "-m",
            target_model,
            "-",
        ]
        return cmd, False, run_env

    if provider_model == "claude":
        run_env["CLAUDE_CODE_DISABLE_UNKNOWN_MODEL_WINDOW_ENFORCEMENT"] = "1"
        cmd = [
            "cr",
            "--provider",
            "claude",
            "-p",
            "--output-format",
            "stream-json",
            "--verbose",
            "--dangerously-skip-permissions",
            "--max-turns",
            "25",
            "--strict-mcp-config",
        ]
        if system_prompt_file and system_prompt_file.is_file():
            cmd += ["--append-system-prompt-file", str(system_prompt_file.resolve())]
        return cmd, True, run_env

    if provider_model in ("claude-deepseek", "claude-ollama"):
        run_env["CLAUDE_CODE_DISABLE_UNKNOWN_MODEL_WINDOW_ENFORCEMENT"] = "1"
        backend_tag = "@ollama" if provider_model == "claude-ollama" else "@deepseek"
        cmd = [
            "cr",
            backend_tag,
            "--provider",
            "claude",
            "-p",
            "--output-format",
            "stream-json",
            "--verbose",
            "--dangerously-skip-permissions",
            "--max-turns",
            "25",
            "--strict-mcp-config",
        ]
        if system_prompt_file and system_prompt_file.is_file():
            cmd += ["--append-system-prompt-file", str(system_prompt_file.resolve())]
        return cmd, True, run_env

    if provider_model.startswith("gemini"):
        agy_model = "gemini-4-hydrogen-high" if provider_model in ("gemini", "gemini-1") else provider_model
        cmd = [
            str(home / ".local/bin/agy"),
            "--model",
            agy_model,
            "--output-format",
            "stream-json",
            "--dangerously-skip-permissions",
        ]
        return cmd, False, run_env

    if provider_model in ("ollama", "hybrid-coder"):
        cmd = [opencode_wrapper, "run", "--format", "json", "-m", "litellm/hybrid-coder"]
        return cmd, False, run_env

    gateway_key = resolve_secret("LITELLM_API_KEY", run_env)
    model = "deepseek/deepseek-chat"
    if gateway_key:
        run_env["LITELLM_API_KEY"] = gateway_key
        model = "litellm/deepseek-flash" if provider_model == "deepseek-flash" else "litellm/deepseek-v4-pro"
    cmd = [opencode_wrapper, "run", "--format", "json", "-m", model]
    return cmd, False, run_env


def private_write(path, data):
    with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "wb") as stream:
        stream.write(data)


def exchange(child, payload, timeout, diagnostics):
    """Pump all three pipes concurrently under a single attempt deadline."""
    deadline = time.monotonic() + timeout
    pending = memoryview(payload.encode("utf-8"))
    output = bytearray()
    errors = bytearray()
    try:
        with selectors.DefaultSelector() as pipes:
            for stream in (child.stdout, child.stderr, child.stdin):
                os.set_blocking(stream.fileno(), False)
                pipes.register(stream, selectors.EVENT_WRITE if stream is child.stdin else selectors.EVENT_READ)
            while pipes.get_map():
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    raise TimeoutError
                for key, _ in pipes.select(remaining):
                    stream = key.fileobj
                    if stream is child.stdin:
                        if pending:
                            try:
                                pending = pending[os.write(key.fd, pending[:65536]) :]
                            except BrokenPipeError:
                                pending = pending[:0]
                        if not pending:
                            pipes.unregister(stream)
                            stream.close()
                        continue
                    chunk = os.read(key.fd, 65536)
                    if not chunk:
                        pipes.unregister(stream)
                        stream.close()
                    elif stream is child.stdout:
                        if len(output) + len(chunk) > MAX_STDOUT:
                            raise ValueError("CLI exceeded output limit")
                        output.extend(chunk)
                    elif len(errors) <= MAX_STDERR:
                        errors.extend(chunk[: MAX_STDERR + 1 - len(errors)])
            child.wait(timeout=max(0, deadline - time.monotonic()))
        return io.StringIO(output.decode("utf-8"))
    except subprocess.TimeoutExpired as error:
        raise TimeoutError from error
    finally:
        for stream in (child.stdin, child.stdout, child.stderr):
            stream.close()
        if len(errors) > MAX_STDERR:
            marker = b"\n[stderr truncated]\n"
            errors[MAX_STDERR - len(marker) :] = marker
        private_write(diagnostics, errors)


def parse_output_stream(output_file):
    events, parts, failures = [], [], []
    reply_bytes = 0
    saw_tool = False
    waiting_for_result = False
    in_delta = False

    def reset_reply():
        nonlocal reply_bytes, in_delta
        in_delta = False
        parts.clear()
        reply_bytes = 0

    def observe_tool():
        nonlocal saw_tool
        saw_tool = True
        reset_reply()

    def append_reply(value, delta=False):
        nonlocal reply_bytes, in_delta
        if not isinstance(value, str):
            failures.append("CLI reply text is not a string")
            return
        if not delta and not value.strip():
            return
        extend = delta and in_delta
        reply_bytes += len(value.encode("utf-8")) + int(bool(parts) and not extend)
        if reply_bytes > MAX_TEXT:
            failures.append("CLI reply exceeds text limit")
            return
        if extend:
            parts[-1] += value
        else:
            parts.append(value)
        in_delta = delta

    session = None
    output_file.seek(0)
    for index in range(MAX_RECORDS + 1):
        line = output_file.readline(MAX_RECORD + 2)
        if not line:
            break
        if index >= MAX_RECORDS:
            observe_tool()
            failures.append("CLI exceeded event count")
            break
        if len(line.rstrip("\r\n").encode("utf-8")) > MAX_RECORD:
            observe_tool()
            failures.append("CLI event exceeds record limit")
            break
        try:
            item = json.loads(line)
        except (ValueError, RecursionError):
            if line.lstrip().startswith("{"):
                observe_tool()
                failures.append("Malformed CLI event")
                break
            continue
        if not isinstance(item, dict):
            continue
        kind = item.get("type") or item.get("event")
        if kind in ("thread.started", "init"):
            init_obj = item.get("init") if isinstance(item.get("init"), dict) else {}
            session = (
                item.get("thread_id")
                or item.get("session_id")
                or item.get("conversation_id")
                or init_obj.get("conversation_id")
                or session
            )
        if kind == "step_update":
            su = item.get("step_update") if isinstance(item.get("step_update"), dict) else item
            step_type = su.get("step_type")
            step_state = su.get("state") or su.get("status")
            if step_state in ("ACTIVE", "DONE"):
                waiting_for_result = True
            if step_type not in ("user_input", "PLANNER_RESPONSE", "agent_response"):
                observe_tool()
            if step_type in ("PLANNER_RESPONSE", "agent_response"):
                if step_type == "agent_response" or step_state == "DONE":
                    append_reply(su.get("text_delta", su.get("content", "")), "text_delta" in su)
        if kind in ("item.started", "item.completed"):
            record = item["item"] if isinstance(item.get("item"), dict) else {}
            if kind == "item.completed" and record.get("type") == "agent_message":
                append_reply(record.get("text"))
            if record.get("type") in ("command_execution", "mcp_tool_call", "web_search", "file_change"):
                observe_tool()
            if kind == "item.completed" and record.get("type") == "command_execution" and len(events) < MAX_EVENTS:
                events.append({"command": "[native command; contents private]", "exitCode": record.get("exit_code")})
        if kind in ("turn.completed", "result", "step_finish") and len(events) < MAX_EVENTS:
            part = item["part"] if isinstance(item.get("part"), dict) else {}
            usage = item.get("usage", part.get("tokens"))
            if isinstance(usage, dict):
                events.append(
                    {
                        "usage": {
                            k: v
                            for k, v in usage.items()
                            if isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)
                        }
                    }
                )
        if item.get("is_api_error_message") or item.get("error"):
            failures.append("CLI API error")
            continue
        if kind == "result":
            waiting_for_result = False
            if item.get("subtype") == "error_max_turns" or item.get("terminal_reason") == "max_turns":
                failures.append("CLI reached the provider turn limit")
                continue
            if (
                item.get("is_error")
                or item.get("terminal_reason") == "api_error"
                or str(item.get("subtype", "")).startswith("error_")
            ):
                failures.append("CLI reported an error result")
                session = item.get("session_id", session)
                continue
            res_obj = item.get("result")
            if isinstance(res_obj, dict):
                if (item.get("event") == "result" or "status" in res_obj) and res_obj.get("status") != "SUCCESS":
                    failures.append("CLI reported an unsuccessful final status")
                elif item.get("event") == "result" or "response" in res_obj:
                    reset_reply()
                    append_reply(res_obj.get("response"))
                session = res_obj.get("conversation_id") or item.get("session_id") or session
            else:
                if not isinstance(res_obj, str):
                    failures.append("CLI result is not text")
                    continue
                res_str = res_obj
                if re.match(
                    r"^(Failed to authenticate:|API Error:\s*Request rejected|API Error:\s*\d{3}\b)",
                    res_str.strip(),
                    re.I,
                ):
                    failures.append("CLI returned upstream error string")
                    continue
                if res_str.strip():
                    reset_reply()
                    append_reply(res_str)
                session = item.get("session_id", session)
        if kind in ("error", "turn.failed"):
            err_msg = str(item.get("message") or item.get("error") or "")
            if kind == "turn.failed" or not re.search(r"(Heads up:|Reconnecting)", err_msg, re.I):
                failures.append("CLI reported a failure event")
        if kind == "assistant":
            msg_obj = item.get("message") if isinstance(item.get("message"), dict) else {}
            content_list = msg_obj.get("content") if isinstance(msg_obj.get("content"), list) else []
            for block in content_list:
                if isinstance(block, dict) and block.get("type") == "text":
                    append_reply(block.get("text"))
                elif isinstance(block, dict) and block.get("type") == "tool_use":
                    observe_tool()
            session = item.get("session_id", session)
        if kind == "tool_use":
            observe_tool()
        if kind == "text":
            part = item["part"] if isinstance(item.get("part"), dict) else {}
            append_reply(part.get("text"))
            session = item.get("sessionID", session)
    if waiting_for_result:
        observe_tool()
        failures.append("Incomplete Antigravity turn")
    return events, parts, session, failures, saw_tool


def stop_cli_group(child):
    """Stop this session and distinguish a vanished group from denied cleanup."""
    try:
        os.killpg(child.pid, signal.SIGTERM)
        try:
            child.wait(timeout=2)
        except subprocess.TimeoutExpired:
            pass
        os.killpg(child.pid, signal.SIGKILL)
    except ProcessLookupError:
        pass
    except PermissionError:
        if child.poll() is None:
            raise
        # During teardown a group may briefly be inaccessible. Only probe for
        # disappearance after denial. Never send it another destructive signal.
        for delay in (0.01, 0.02, 0.04, 0.08):
            time.sleep(delay)
            try:
                os.killpg(child.pid, 0)
            except ProcessLookupError:
                return
            except PermissionError:
                continue
            break
        raise
    child.wait(timeout=2)


def main():
    p = argparse.ArgumentParser()
    p.add_argument(
        "--provider-model",
        default="codex",
        choices=[
            "codex",
            "claude",
            "deepseek",
            "deepseek-v4-pro",
            "deepseek-flash",
            "ollama",
            "hybrid-coder",
            "opencode",
            "claude-deepseek",
            "claude-ollama",
            "codex-deepseek",
            "codex-ollama",
            "gemini",
            "gemini-1",
            "gemini-4-hydrogen-high",
            "gemini-4-carbon-high",
            "gemini-4-argon-high",
            "gemini-3.8-flash-high",
        ],
    )
    p.add_argument("--system-prompt-file", type=Path)
    a = p.parse_args()
    if a.system_prompt_file and not a.system_prompt_file.is_file():
        p.error("Cannot read requested system prompt file")
    raw_prompt = sys.stdin.read()
    env = os.environ.copy()
    home = Path.home()
    env["PATH"] = ":".join(
        [
            str(home / ".volta/bin"),
            str(home / ".local/bin"),
            str(home / "ai/tools/bin"),
            env.get("PATH", "/usr/bin:/bin"),
        ]
    )
    for key in (
        "GOOGLE_API_KEY",
        "GEMINI_API_KEY",
        "OPENAI_API_KEY",
        "CODEX_API_KEY",
        "CODEX_ACCESS_TOKEN",
        "OPENAI_BASE_URL",
        "ANTHROPIC_API_KEY",
        "ANTHROPIC_AUTH_TOKEN",
        "ANTHROPIC_BASE_URL",
        "CLAUDE_CODE_OAUTH_TOKEN",
        "GITHUB_ENV",
        "GITHUB_PATH",
        "GITHUB_OUTPUT",
        "GITHUB_STEP_SUMMARY",
        "GITHUB_STATE",
        "GITHUB_TOKEN",
        "GH_TOKEN",
        "ACTIONS_RUNTIME_TOKEN",
        "ACTIONS_ID_TOKEN_REQUEST_TOKEN",
        "GITHUB_ACTIONS",
    ):
        env.pop(key, None)
    workspace = env.get("AI_RUN_WORKSPACE", os.getcwd())
    # Only the executor supplies Paperclip routing, identity and credentials.
    timeout = 3600.0
    context = re.match(r"<fleet-run>([^\n]+)</fleet-run>", raw_prompt)
    if context:
        run = json.loads(context.group(1))
        candidate = Path(run["workspace"]).resolve()
        logs = Path(run["logdir"]).resolve()
        candidate.relative_to(home / "ai/worktrees")
        logs.relative_to(home / "ai/logs")
        workspace = str(candidate)
        env.update(
            {
                "AI_RUN_ID": run["runId"],
                "AI_RUN_WORKSPACE": workspace,
                "AI_RUN_LOG_DIR": str(logs),
                "AI_FLEET_REPORT": str(logs / "agent-report.json"),
            }
        )
        if "deadlineEpoch" in run:
            deadline = float(run["deadlineEpoch"])
            if not math.isfinite(deadline):
                raise ValueError("Run deadline must be finite")
            timeout = min(timeout, deadline - time.time())
    deadline_monotonic = time.monotonic() + timeout
    root = Path(__file__).resolve().parents[2]
    skills_root = root
    identity_path = home / ".config/agent-fleet/machine.json"
    if identity_path.is_file():
        identity = json.loads(identity_path.read_text())
        if isinstance(identity.get("profile"), str):
            skills_root = Path(identity["profile"]).expanduser().resolve().parents[1]
    if not (skills_root / "bin/opencode-deepseek.sh").is_file():
        skills_root = home / "ai/repos/agent-skills"

    if not Path(workspace).is_dir():
        p.error("Invalid fleet workspace")
    logdir = Path(env.get("AI_RUN_LOG_DIR", home / "ai/logs/manual"))
    logdir.mkdir(parents=True, exist_ok=True, mode=0o700)
    trace = logdir / ("compute-" + str(time.time_ns()) + ".json")

    # Determine task tier: 'frontier' (OpenSpec / Architecture / Security) vs 'throughput' (DeepSeek / Ollama offload)
    task_tier = classify_task_tier(raw_prompt, env)
    candidates = []
    if a.provider_model in ("ollama", "hybrid-coder", "claude-ollama", "codex-ollama"):
        candidates = [
            a.provider_model,
            "ollama",
            "claude-ollama",
            "codex-ollama",
            "claude-deepseek",
            "deepseek",
            "codex-deepseek",
            "codex",
            "claude",
            "gemini",
        ]
    elif a.provider_model in (
        "deepseek",
        "deepseek-v4-pro",
        "deepseek-flash",
        "opencode",
        "claude-deepseek",
        "codex-deepseek",
    ):
        if a.system_prompt_file:
            candidates = ["claude-deepseek", "deepseek", "codex", "claude", "gemini"]
        else:
            candidates = [a.provider_model, "claude-deepseek", "deepseek", "codex", "claude", "gemini"]
    elif task_tier == "throughput":
        # Offload routine/throughput work onto DeepSeek through the fastest prompt-cached CLI harness first!
        candidates = ["claude-deepseek", "deepseek", a.provider_model, "codex", "claude", "gemini"]
    else:
        # Frontier tier: preserve requested subscription harness first (including claude!), with DeepSeek + peer fallbacks
        candidates = [a.provider_model]
        for fb in ("claude", "codex", "claude-deepseek", "codex-deepseek", "deepseek", "gemini"):
            if fb not in candidates:
                candidates.append(fb)
    # Deduplicate while preserving order
    deduped_candidates = []
    for c in candidates:
        if c not in deduped_candidates:
            deduped_candidates.append(c)
    candidates = deduped_candidates[:2]
    if a.system_prompt_file:
        persisted_prompt = logdir / f"system-prompt-{time.time_ns()}.md"
        try:
            private_write(persisted_prompt, a.system_prompt_file.read_bytes())
        except OSError:
            p.error("Cannot snapshot requested system prompt file")
        a.system_prompt_file = persisted_prompt

    events, parts, failures = [], [], []
    session = None
    child = None
    code = 1
    active_model = a.provider_model
    started = time.monotonic()

    def interrupted(signum, frame):
        raise InterruptedError("CLI adapter interrupted")

    for signum in (signal.SIGTERM, signal.SIGINT):
        signal.signal(signum, interrupted)

    try:
        if time.monotonic() >= deadline_monotonic:
            raise TimeoutError("Run deadline already expired; CLI was not launched")

        for candidate_model in candidates:
            if time.monotonic() >= deadline_monotonic:
                code = 124
                break
            active_model = candidate_model
            command, uses_prompt_file_flag, run_env = build_command(
                candidate_model, home, skills_root, a.system_prompt_file, env
            )
            prompt = raw_prompt
            if a.system_prompt_file and not uses_prompt_file_flag and a.system_prompt_file.is_file():
                prompt = (
                    "<openclaw-policy>\n" + a.system_prompt_file.read_text() + "\n</openclaw-policy>\n" + raw_prompt
                )

            run_cmd = list(command)
            stdin_payload = prompt
            if candidate_model.startswith("gemini"):
                run_cmd.extend(["--input-format", "stream-json"])
                stdin_payload = json.dumps({"event": "user", "message": {"content": prompt}}) + "\n"

            remaining = deadline_monotonic - time.monotonic()
            if remaining <= 0:
                code = 124
                break
            diagnostics = logdir / f"cli-{time.time_ns()}.stderr"
            child = subprocess.Popen(
                run_cmd,
                cwd=workspace,
                env=run_env,
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                start_new_session=True,
            )
            try:
                output = exchange(child, stdin_payload, min(remaining, 300.0), diagnostics)
                code = child.returncode
            finally:
                stopping, child = child, None
                stop_cli_group(stopping)

            c_events, c_parts, c_session, c_failures, saw_tool = parse_output_stream(output)
            if code == 124:
                failures.append(f"{candidate_model}: CLI exceeded run deadline")
                break

            valid_parts = [
                pt
                for pt in c_parts
                if pt.strip()
                and not re.match(
                    r"^(Failed to authenticate:|API Error:\s*Request rejected|API Error:\s*\d{3}\b)", pt.strip(), re.I
                )
            ]
            last_non_empty = [pt.strip() for pt in c_parts if pt.strip()]
            last_is_upstream_err = bool(
                last_non_empty
                and re.match(
                    r"^(Failed to authenticate:|API Error:\s*Request rejected|API Error:\s*\d{3}\b)",
                    last_non_empty[-1],
                    re.I,
                )
            )
            if valid_parts and not last_is_upstream_err and code == 0 and not c_failures:
                events = c_events
                parts = valid_parts
                session = c_session
                failures = []
                code = 0
                break
            else:
                failures.extend(c_failures or [f"{candidate_model}: CLI produced no final reply"])
                code = code or 1
                if saw_tool:
                    break
    except (
        OSError,
        ValueError,
        TimeoutError,
        InterruptedError,
        OverflowError,
        RecursionError,
        subprocess.TimeoutExpired,
    ) as error:
        failures.append(
            f"{active_model}: CLI exceeded run deadline" if isinstance(error, TimeoutError) else type(error).__name__
        )
        code = 124 if isinstance(error, TimeoutError) else 1
    finally:
        # An interrupt can arrive between Popen returning and exchange starting.
        if child is not None:
            try:
                stop_cli_group(child)
            except (OSError, subprocess.TimeoutExpired) as error:
                failures.append(type(error).__name__)
                code = 1
        try:
            revision = subprocess.check_output(
                ["git", "rev-parse", "HEAD"],
                cwd=skills_root,
                text=True,
                timeout=5,
                stderr=subprocess.DEVNULL,
            ).strip()
        except (OSError, subprocess.SubprocessError):
            revision = None
        private_write(
            trace,
            (
                json.dumps(
                    {
                        "adapterRevision": revision,
                        "adapterSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
                        "inputCharacters": len(raw_prompt),
                        "runId": env.get("AI_RUN_ID"),
                        "runtime": active_model,
                        "requestedRuntime": a.provider_model,
                        "taskTier": task_tier,
                        "router": active_model not in ("deepseek", "ollama", "hybrid-coder", "opencode"),
                        "session": session,
                        "exitCode": code,
                        "durationSeconds": round(time.monotonic() - started, 3),
                        "events": events,
                        "failures": failures,
                        "systemPromptTransport": "file" if a.system_prompt_file else "none",
                    },
                    indent=2,
                )
                + "\n"
            ).encode(),
        )

    if code or not any(pt.strip() for pt in parts):
        print(f"{active_model} exited {code or 1}; private diagnostics: {logdir}", file=sys.stderr)
        return code or 1

    final_parts = parts
    if len(final_parts) > 1 and re.match(
        r"^(i['\u2019]ll\b|let me\b|i am going to\b|i'm going to\b)", final_parts[0].strip(), re.I
    ):
        final_parts = final_parts[-1:]
    print(json.dumps({"result": "\n".join(final_parts), "session_id": session}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
