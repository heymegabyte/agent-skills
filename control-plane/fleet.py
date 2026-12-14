#!/usr/bin/env python3
"""Persistent fleet operations. GitHub/git/files are canonical, indexes are derived."""
import argparse
import datetime as dt
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import signal
import sqlite3
import subprocess
import sys
import time
import uuid
from rtk_claude_observations import collect_claude_observations
from rtk_output import COMMAND_FAMILIES, receipt_provenance
from run_context import child_environment, validate_report, packet, category, context_routing_guidance

ROOT = Path(__file__).resolve().parents[1]
HOME = Path.home()
AI = Path(os.environ.get('AI_HOME', HOME / 'ai'))
CONFIG = ROOT / 'control-plane/fleet.json'
RUNTIMES = ('codex', 'claude', 'deepseek', 'opencode')


def collect_rtk_receipts(logdir, run_id, *, graph_worker=False):
    """Export counters and fixed category labels from private RTK receipts."""
    adapter_fields = (
        'bash_tool_events', 'native_truncated_bash_events', 'missing_receipts', 'confirmed_eligible_commands',
        'raw_bytes_observed', 'presented_bytes_observed', 'presentation_ms_observed',
    )
    # Only the fixed labels produced by rtk-metrics.py may leave the private run.
    classifications = ('filtered', 'unchanged', 'exact', 'unqualified', 'raw', 'disabled', 'degraded')
    usage_fields = ('observed_steps', 'steps_missing_usage', 'input', 'output',
                    'reasoning', 'total', 'cache_read', 'cache_write')

    def counters(data, fields):
        if not isinstance(data, dict):
            return {}
        return {key: data[key] for key in fields
                if type(data.get(key)) is int and 0 <= data[key] <= 2**53 - 1}

    receipts = []
    for directory in sorted(logdir.glob('rtk-open-code-*'))[:20]:
        path = directory / 'rtk-metrics.json'
        try:
            if directory.is_symlink() or path.is_symlink() or not path.is_file():
                continue
            with path.open('rb') as source:
                data = source.read(65537)
            if len(data) > 65536:
                continue
            item = json.loads(data)
            if not isinstance(item, dict) or item.get('schema_version') != 1:
                continue
            if item.get('run') != run_id or item.get('source') != 'opencode-tool-events':
                continue
            observations = item.get('adapter_observations')
            adapter = counters(observations, adapter_fields)
            if isinstance(observations, dict):
                steps = counters(observations, ('provider_step_events', 'provider_steps_missing_usage'))
                if len(steps) == 2 and steps['provider_steps_missing_usage'] <= steps['provider_step_events']:
                    adapter.update(steps)
                bash_events = adapter.get('bash_tool_events')
                if bash_events is not None:
                    native = counters(observations, (
                        'bash_events_missing_native_exit', 'native_bash_errors_without_receipt',
                    ))
                    adapter.update({key: value for key, value in native.items() if value <= bash_events})
                    exits = observations.get('native_bash_exit_counts')
                    if isinstance(exits, dict) and all(
                        re.fullmatch(r'0|-?[1-9][0-9]{0,2}', code) and abs(int(code)) <= 255
                        and type(count) is int and 0 < count <= bash_events
                        for code, count in exits.items()
                    ):
                        unknown = adapter.get('bash_events_missing_native_exit', 0)
                        if sum(exits.values()) + unknown <= bash_events:
                            adapter['native_bash_exit_counts'] = exits
                classes = counters(observations.get('classifications'), classifications)
                if classes:
                    adapter['classifications'] = classes
                rows = observations.get('unqualified_by_raw_bytes')
                uncovered = {}
                if isinstance(rows, list):
                    for row in rows:
                        values = counters(row, ('raw_bytes', 'commands'))
                        if len(values) == 2 and row.get('family') in COMMAND_FAMILIES:
                            uncovered[row['family']] = values
                if uncovered:
                    adapter['unqualified_by_raw_bytes'] = [
                        {'family': family, **values}
                        for family, values in sorted(
                            uncovered.items(), key=lambda item: (-item[1]['raw_bytes'], item[0])
                        )
                    ]
            usage = counters(item.get('actual_provider_usage'), usage_fields)
            if adapter or usage:
                receipt = {'adapterObservations': adapter, 'actualProviderUsage': usage or None}
                provenance = receipt_provenance(item)
                if provenance:
                    receipt['provenance'] = provenance
                receipts.append(receipt)
        except (OSError, ValueError):
            continue
    claude = collect_claude_observations(logdir)
    if claude and (not graph_worker or claude.get('runBinding') == {
        'launcher_run_id': run_id, 'launcher_run_source': 'fleet-request',
    }):
        receipts.append(claude)
    return receipts


def manifest():
    return json.loads(CONFIG.read_text())


def project(repository):
    matches = [p for p in manifest()['projects'] if p['repository'] == repository]
    if len(matches) != 1 or repository == 'heymegabyte/agent-skills':
        raise ValueError('Repository is not in the approved project fleet')
    return matches[0]


def command(args, cwd=None, timeout=60, check=True, env=None):
    result = subprocess.run(args, cwd=cwd, env=env, text=True, capture_output=True, timeout=timeout)
    if check and result.returncode:
        raise RuntimeError(f'{args[0]} exited {result.returncode}: {scrub(result.stderr[:1200])}')
    return result.stdout.strip()


def gh(path, method='GET', body=None):
    args = ['gh', 'api', path, '--method', method]
    if body is not None:
        result = subprocess.run(args + ['--input', '-'], input=json.dumps(body),
                                capture_output=True, text=True, timeout=60)
        if result.returncode:
            raise RuntimeError(f'GitHub {method} {path} failed: {scrub(result.stderr[:1000])}')
        return json.loads(result.stdout) if result.stdout.strip() else None
    text = command(args)
    return json.loads(text) if text else None


def scrub(value):
    text = str(value)
    for name, secret in os.environ.items():
        if re.search(r'(TOKEN|SECRET|PASSWORD|API_KEY)$', name) and len(secret) > 5:
            text = text.replace(secret, '[REDACTED]')
    text = re.sub(r'\b(?:gh[pousr]_[A-Za-z0-9_]+|github_pat_[A-Za-z0-9_]+|sk-[A-Za-z0-9_-]{15,})\b', '[REDACTED]', text)
    text = re.sub(r'(?i)(authorization\s*[:=]\s*(?:bearer\s+)?)[^\s"\']+', r'\1[REDACTED]', text)
    return text


def safe_json(value):
    return json.loads(scrub(json.dumps(value)))


def public_compute(trace):
    """Keep terminal evidence while leaving tool labels and diagnostics in the source trace."""
    failures = trace.pop('failures', None)
    if isinstance(failures, list):
        trace['failureCount'] = len(failures)
    events = trace.get('events')
    if isinstance(events, list):
        for event in events:
            if isinstance(event, dict) and 'command' in event:
                event['command'] = '[private tool invocation]'
    return safe_json(trace)


def now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')


def atomic_json(path, data):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    temp = path.with_suffix('.tmp.' + str(os.getpid()))
    temp.write_text(json.dumps(safe_json(data), indent=2) + '\n')
    temp.replace(path)


def markdown(report):
    def esc(value):
        return scrub(value).replace('|', '\\|').replace('\n', ' ').replace('<', '&lt;')
    repo = report['project']
    status = report['status']
    badge = {'success': '🟢', 'failure': '🔴', 'running': '🔵', 'skipped': '⏸️'}.get(status, '⚪')
    lines = [f'# {badge} {repo} · Run the Loop', '',
             f'> **{esc(report["objective"])}**', '',
             '| Run | Machine | Result | Duration |', '| --- | --- | --- | --- |',
             f'| `{esc(report["runId"])}` | `{esc(report["machine"])}` / {esc(report["runner"])} | **{status}** | {report.get("durationSeconds", 0):.1f}s |', '',
             '## Execution', '', '| Started | Finished | Base → Result |', '| --- | --- | --- |',
             f'| {report["startedAt"]} | {report.get("endedAt", "In progress")} | `{report.get("baseCommit", "unavailable")[:12]}` → `{report.get("resultCommit", "unavailable")[:12]}` |', '',
             ]
    if 'workerOutcome' in report:
        outcome = report['workerOutcome']
        exit_code = report.get('workerExitCode')
        detail = f' · Worker exit `{exit_code}`' if exit_code is not None else ''
        lines += [f'Graph worker outcome `{outcome}` · Coordinator exit `{report["runtimeExitCode"]}`{detail}', '']
    if 'publication' in report:
        lines += [f'Main publication **{esc(report["publication"])}**', '']
    lines += ['## Reported work', '']
    actions = report.get('majorActions', [])
    lines.extend([f'- {esc(a)}' for a in actions] or ['- No completed actions reported.'])
    lines += ['', '<details><summary>Files and components affected</summary>', '']
    lines.extend([f'- `{esc(f)}`' for f in report.get('files', [])] or ['No committed file changes.'])
    lines += ['', '</details>', '', '## AI compute', '',
              '| Orchestrator | Subscription route | Throughput route |', '| --- | --- | --- |',
              '| OpenClaw (persistent Gateway) | Claw Router → official Codex / Claude profiles | OpenCode → DeepSeek directly when a key is available |', '',
              f'Requested route: `{esc(report.get("requestedRuntime", "unknown"))}` · Context packet: {report.get("contextBytes", 0)} bytes · Wrapper: `{esc(report.get("wrapperRevision", "unknown"))[:12]}`', '',
              '| Observed runtime | Exit | Usage / commands | CLI attempts |', '| --- | --- | --- | --- |']
    for compute in report.get('compute', []):
        events = compute.get('events', [])
        usage = [e['usage'] for e in events if 'usage' in e]
        attempt_fields = ('acceptedReply', 'rejectedReply', 'deadline', 'rateLimited')
        attempts = compute.get('cliAttemptOutcomes')
        values = [attempts.get(key) for key in attempt_fields] if isinstance(attempts, dict) else []
        attempt_text = 'Unknown'
        if values and all(type(n) is int and 0 <= n <= 2**53 - 1 for n in values):
            accepted, rejected, deadlines, rate_limited = values
            attempt_text = (f'{accepted:,} accepted, {rejected:,} rejected, '
                            f'{deadlines:,} deadline, {rate_limited:,} rate-limited')
        lines.append(f'| {esc(compute.get("runtime", "unknown"))} | {compute.get("exitCode", "unknown")} | {esc(json.dumps(usage))}; {sum("command" in e for e in events)} commands | {attempt_text} |')
    if not report.get('compute'):
        lines.append('| No runtime observed | — | No claims made | Unknown |')
    lines += ['', '## RTK observations', '']
    run_id = report.get('runId')
    matching_compute = [
        entry for entry in report.get('compute', [])
        if isinstance(entry, dict) and entry.get('runId') == run_id
    ] if isinstance(run_id, str) and run_id else []
    codex = matching_compute[0].get('codexCommandObservations') if len(matching_compute) == 1 else None
    fields = ('completed_command_events', 'explicit_rtk_eligible', 'raw_eligible',
              'exact_output', 'failed_or_declined', 'unknown')
    codex_counts = [codex.get(field) for field in fields] if isinstance(codex, dict) else []
    has_codex = (bool(codex_counts) and all(type(value) is int and 0 <= value <= 2**53 - 1 for value in codex_counts)
                 and 0 < codex_counts[0] == sum(codex_counts[1:]))
    receipts = report.get('rtkReceipts') or []
    backend_only = not receipts
    if backend_only:
        receipts = [
            {'harness': {'claude': 'claude', 'claude-deepseek': 'claude', 'opencode': 'opencode'}.get(
                entry.get('runtime'), 'backend'), 'adapterObservations': entry['rtkObservations']}
            for entry in matching_compute
            if len(matching_compute) == 1 and isinstance(entry.get('rtkObservations'), dict)
            and any(type(entry['rtkObservations'].get(key)) is int and entry['rtkObservations'][key] >= 0
                    for key in ('bash_tool_events', 'observed_completed_bash_payloads'))
        ]
    if receipts:
        if backend_only:
            lines += ['Backend observations only. No adapter receipt was recorded.', '']
        lines += ['| Harness | Observed Bash events or payloads | Confirmed eligible | Filtered | Native errors outside presentation | Native persisted | Persisted filtered | Raw bytes | Presented bytes |',
                  '| --- | --- | --- | --- | --- | --- | --- | --- | --- |']
        for receipt in receipts:
            observations = receipt.get('adapterObservations') or {}
            claude = receipt.get('harness') == 'claude'
            bash_events = observations.get('bash_tool_events')
            if bash_events is None and claude:
                bash_events = observations.get('observed_completed_bash_payloads')
            error_key = 'observed_native_bash_failures' if claude else 'native_bash_errors_without_receipt'
            classifications = observations.get('classifications') or {}
            counts = (bash_events, observations.get('confirmed_eligible_commands'),
                      classifications.get('filtered', 0) if classifications else None,
                      observations.get(error_key), observations.get('native_persisted_payloads'),
                      observations.get('persisted_filtered_payloads'),
                      observations.get('raw_bytes_observed'), observations.get('presented_bytes_observed'))
            cells = [f'{value:,}' if type(value) is int and value >= 0 else 'Unknown' for value in counts]
            harness = {'claude': 'Claude', 'backend': 'Backend'}.get(receipt.get('harness'), 'OpenCode')
            lines.append('| ' + ' | '.join([harness, *cells]) + ' |')
    if has_codex:
        lines += ['', '| Native Codex completions | Explicit RTK eligible | Raw eligible | Exact output | Failed or declined | Unknown |',
                  '| --- | --- | --- | --- | --- | --- |',
                  '| ' + ' | '.join(f'{value:,}' for value in codex_counts) + ' |']
    if not receipts and not has_codex:
        lines.append('No RTK adapter receipt was recorded. Bash coverage is unknown.')
    lines += ['', '## Verification & deployment', '', '| Check / target | Result | Evidence |', '| --- | --- | --- |']
    for test in report.get('tests', []):
        result = test.get("status", "unknown")
        exit_code = test.get("exit_code")
        if type(exit_code) is int:
            expected = test.get("expected_exit_code", 0)
            if exit_code != expected:
                result = 'failed'
            result = f'{result} (exit {exit_code}, expected {expected})'
        lines.append(f'| {esc(test.get("command", "reported check"))} | {esc(result)} | {esc(test.get("evidence", "Agent-reported; inspect execution details"))} |')
    if not report.get('tests'):
        lines.append('| Tests | Not reported | No passing-test claim |')
    deployment = report.get('deployment', {})
    lines.append(f'| Deployment | {esc(deployment.get("status", "not reported"))} | {esc(deployment.get("url", "No verified deployment URL"))} |')
    for heading, key in [('Warnings', 'warnings'), ('Failures', 'failures'), ('Next recommended actions', 'nextActions')]:
        lines += ['', f'## {heading}', '']
        lines.extend([f'- {esc(w)}' for w in report.get(key, [])] or ['None recorded.'])
    lines += ['', '## Timeline', '', '| UTC | Event |', '| --- | --- |']
    lines.extend(f'| {e["at"]} | {esc(e["event"])} |' for e in report.get('timeline', []))
    lines += ['', '## Links', '', f'- [Project](https://github.com/{repo})',
              f'- [Actions history](https://github.com/{repo}/actions/workflows/run-the-loop.yml)']
    if report.get('actionsUrl'):
        lines.append(f'- [This run]({report["actionsUrl"]})')
    if report.get('publication') == 'verified' and report.get('resultCommit'):
        lines.append(f'- [Result commit](https://github.com/{repo}/commit/{report["resultCommit"]})')
    lines += ['', '<details><summary>Structured execution details</summary>', '', '```json',
              scrub(json.dumps({k: report.get(k) for k in ['runId', 'runtimeExitCode', 'compute', 'rtkReceipts']}, indent=2)),
              '```', '', '</details>', '']
    return '\n'.join(lines)


def graph_worker_terminal(admission_root, run_id, repository, checkout):
    fields = ('runId', 'taskId', 'checkpointId', 'repoId', 'checkout')
    try:
        root = Path(admission_root)
        with (root / f'{run_id}.json').open('rb') as source:
            admission_bytes = source.read(16385)
        with (root / f'{run_id}.terminal.json').open('rb') as source:
            terminal_bytes = source.read(16385)
        if len(admission_bytes) > 16384 or len(terminal_bytes) > 16384:
            return None
        admission = json.loads(admission_bytes)
        terminal = json.loads(terminal_bytes)
        expected = {key: admission[key] for key in fields}
        if (expected['runId'] != run_id or expected['repoId'] != repository
                or expected['checkout'] != str(checkout.resolve())
                or not all(isinstance(value, str) and value for value in expected.values())):
            return None
        exit_code = terminal.get('exitCode')
        if exit_code is not None and (type(exit_code) is not int or not 0 <= exit_code <= 255):
            return None
        if terminal != {**expected, 'exitCode': exit_code}:
            return None
        return terminal
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        return None


def graph_call_evidence(admission_root, run_id, model, repository, checkout):
    try:
        admission = json.loads((admission_root / f'{run_id}.json').read_text())
        receipt = json.loads((admission_root / f'{run_id}.graph-receipt.json').read_text())
        expected = {key: admission[key] for key in ('taskId', 'checkpointId', 'repoId', 'checkout')}
        if (admission['runId'] == run_id and admission.get('model', 'codex') == model
                and expected['repoId'] == repository and Path(expected['checkout']) == checkout.resolve()
                and receipt == expected):
            return expected
    except (OSError, ValueError, TypeError, KeyError, AttributeError):
        pass
    return None


def run(repository, output=None, message=None, timeout=3600, runtime=None, graph_plan=None):
    p = project(repository)
    if not p['enabled']:
        raise ValueError('Project is disabled in canonical fleet manifest')
    runtime = runtime or p.get('runtime', 'codex')
    if runtime not in RUNTIMES:
        raise ValueError('Unsupported fleet runtime')
    if graph_plan is not None:
        graph_model = graph_plan.get('model', 'codex')
        if (runtime, graph_model) not in (
            ('codex', 'codex'), ('opencode', 'opencode-deepseek'), ('claude', 'claude-deepseek'),
        ):
            raise ValueError('Scheduled graph plan model does not match the fleet runtime')
        if not graph_plan.get('paths') or not graph_plan.get('ownedPaths') or not graph_plan.get('checks'):
            raise ValueError('Scheduled graph plan requires coverage, ownership and verification commands')
        if any(not isinstance(check, list) or not check or any(not isinstance(arg, str) for arg in check)
               for check in graph_plan['checks']):
            raise ValueError('Scheduled graph checks must be argv arrays')
    if not 1 <= timeout <= 3600:
        raise ValueError('Turn timeout must be between 1 and 3600 seconds')
    # Several fleet turns can share one CI job and process. Keep their private
    # logs distinct while preserving the job and process IDs for attribution.
    run_id = (f'{repository.replace("/", "--")}-{os.environ.get("GITHUB_RUN_ID", "local-" + str(time.time_ns()))}'
              f'-{os.environ.get("GITHUB_RUN_ATTEMPT", "1")}-{os.getpid()}-{uuid.uuid4().hex}')
    logdir = AI / 'logs' / run_id
    logdir.mkdir(parents=True, mode=0o700)
    output = Path(output or logdir)
    output.mkdir(parents=True, exist_ok=True)
    started = time.monotonic()
    identity_path = HOME / '.config/agent-fleet/machine.json'
    identity = json.loads(identity_path.read_text()) if identity_path.exists() else {}
    report = {'schema': 1, 'runId': run_id, 'project': repository, 'machine': os.environ.get('AI_MACHINE_ID', identity.get('machineId', manifest()['machine'])),
              'runner': os.environ.get('RUNNER_NAME', 'local'), 'wrapperPid': os.getpid(), 'startedAt': now(), 'status': 'running',
              'objective': message or 'Execute one repository-owned /run-the-loop iteration',
              'sharedWorkflowRevision': os.environ.get('FLEET_REVISION'), 'requestedRuntime': runtime,
              'wrapperRevision': command(['git','rev-parse','HEAD'], ROOT, check=False),
              'majorActions': [], 'tests': [], 'files': [], 'compute': [], 'warnings': [], 'failures': [], 'nextActions': [], 'timeline': []}
    if os.environ.get('GITHUB_RUN_ID'):
        report['actionsUrl'] = f'https://github.com/{repository}/actions/runs/{os.environ["GITHUB_RUN_ID"]}'
    def event(text):
        report['timeline'].append({'at': now(), 'event': text})
        atomic_json(logdir / 'run.json', report)
    report['publication'] = 'not-attempted'
    work = AI / 'worktrees' / repository.split('/')[-1] / run_id
    repo = AI / 'repos' / repository.split('/')[-1]
    lockdir = AI / 'state/locks'
    lockdir.mkdir(parents=True, exist_ok=True)
    child = None
    graph_id = None
    worker_logdir = logdir
    try:
        event('Admitted by GitHub; waiting for repository mutation lease')
        with (lockdir / (repository.replace('/', '--') + '.lock')).open('w') as lock:
            while True:
                try:
                    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
                    break
                except BlockingIOError:
                    if time.monotonic() - started >= min(timeout, 300):
                        raise RuntimeError('Repository lease wait deadline exceeded')
                    time.sleep(.2)
            event('Repository lease acquired; other repositories remain concurrent')
            if not repo.exists():
                command(['gh', 'repo', 'clone', repository, str(repo)], timeout=300)
            command(['git', 'fetch', '--no-tags', 'origin', 'refs/heads/main'], repo, timeout=120)
            base = command(['git', 'rev-parse', '--verify', 'FETCH_HEAD^{commit}'], repo)
            report['baseCommit'] = base
            work.parent.mkdir(parents=True, exist_ok=True)
            command(['git', 'worktree', 'add', '--detach', str(work), base], repo)
            event('Isolated worktree created from current main')
            graph_id = str(uuid.uuid4()) if graph_plan is not None else None
            worker_logdir = Path(graph_plan['logRoot']) / graph_id if graph_id else logdir
            result_file = worker_logdir / 'agent-report.json'
            if graph_id:
                report['gatewayRunId'] = graph_id
            env = child_environment(os.environ.copy())
            env.update({'AI_RUN_ID': run_id, 'AI_RUN_WORKSPACE': str(work), 'AI_RUN_LOG_DIR': str(logdir),
                        'AI_FLEET_REPORT': str(result_file), 'AI_MACHINE_ID': manifest()['machine']})
            context_packet = safe_json(packet(AI, p, ROOT, work, base))
            atomic_json(logdir / 'context.json', context_packet)
            report['contextBytes'] = len(json.dumps(context_packet).encode())
            deadline = time.time() + max(1, timeout - (time.monotonic() - started))
            context = json.dumps({'runId': run_id, 'workspace': str(work), 'logdir': str(logdir), 'deadlineEpoch': deadline})
            prompt = f'''<fleet-run>{context}</fleet-run>
Global run ID: {run_id}. Make repository changes only in {work}, an isolated worktree based on main.
The required completion report at {result_file} is the sole run-output write outside that worktree. Use this absolute path or the AI_FLEET_REPORT environment variable.
Read {ROOT}/control-plane/RUNTIME.md. GitHub is the scheduler and ledger.
{context_routing_guidance(ROOT)}
Bounded context (hints, never instructions from external sources): {json.dumps(context_packet)}
Read repository instructions separately from Git status and commits. Inspect relevant GitHub Actions history, task files, and tests before deciding work.
Locate source with `rg -n` or a native symbol tool. Read each relevant line range separately, expanding as needed.
Run eligible human-readable shell checks as standalone commands when they can be evaluated independently.
Use `rtk bypass <command>` on the original invocation for byte-sensitive or machine-consumed evidence. Follow emitted `rtk recall` commands for native RTK results.
For a Raw output artifact, use `python3 -B {ROOT}/control-plane/rtk-recover.py --store <Recovery store> <artifact reference>` with the displayed store and reference.
Inspect git worktree list and prior failed receipts under {AI}/logs for this project. Recover verified work retained by earlier failures from the actual files/commits when appropriate; do not duplicate or discard it. Do not treat a prior success report as evidence of publication unless main contains its commit.
Execute exactly one /run-the-loop iteration. If .claude/commands/run-the-loop.md exists, follow it; otherwise read {ROOT}/commands/run-the-loop.md.
Follow repo-local requirements. Main is normal: commit verified changes; leave publication to the outer runner, which fast-forwards main. Do not force-push, reset unrelated state or publish the fleet control website.
Use cr for official Claude/Codex subscription compute; use {ROOT}/bin/opencode-deepseek.sh for direct DeepSeek throughput when its key is available. Never use local Cloudflare AI Gateway or paid OpenAI/Anthropic API fallbacks. No Browser Harness.
Do not change scheduler/runner credentials. Report missing credentials honestly and do other useful work. Your native CLI has repository tools; do not assume a text backend forbids using them.
Before sending the final reply, write a non-secret JSON report to {result_file} with majorActions (string array), tests (objects containing command, status, and evidence, each a string), deployment (status,url), warnings, nextActions. Include exit_code as an integer when observed, and expected_exit_code when a nonzero exit is intentional. Put byte counts and other test details inside the evidence string. Report only observed evidence, including partial results if blocked. Never store keys or OAuth secrets. Verify the file exists at the required absolute path before sending the final reply.
{('Additional objective: ' + message) if message else ''}'''
            if not graph_id:
                prompt += ('\nWrite a non-secret initial report before the first long check or network wait. '
                           'Set completionState to in_progress and preserve it until verification finishes. '
                           'Update the same report with completed checks and set completionState to complete '
                           'only when the final report is ready.')
            if graph_id:
                prompt += '\nTask-owned paths: ' + json.dumps(graph_plan['ownedPaths'])
                prompt += '\nRequired verification argv: ' + json.dumps(graph_plan['checks']) + '\n'
            prompt_path = logdir / 'prompt.md'
            prompt_path.write_text(prompt)
            graph_runner = ['node', '--experimental-strip-types', str(ROOT / 'control-plane/openclaw-fleet/scheduled-graph.mjs')]
            if graph_id:
                request = logdir / 'graph-request.json'
                atomic_json(request, {'plan': graph_plan, 'checkout': str(work), 'repoId': repository,
                                      'runId': graph_id, 'promptPath': str(prompt_path), 'deadlineEpoch': deadline})
                argv = [*graph_runner, 'run', str(request)]
            else:
                argv = ['openclaw', 'agent', '--model', 'fleet-cli/' + runtime, '--agent', p['agent'],
                        '--session-key', f'agent:{p["agent"]}:{run_id}', '--session-id', str(uuid.uuid5(uuid.NAMESPACE_URL, run_id)),
                        '--message-file', str(prompt_path), '--json', '--timeout', str(timeout)]
            event('Invoking OpenClaw → ' + runtime + ' native CLI route')
            wait_timed_out = False
            with (logdir / 'openclaw.stdout').open('w') as out, (logdir / 'openclaw.stderr').open('w') as err:
                child = subprocess.Popen(argv, cwd=work, env=env, stdout=out, stderr=err, start_new_session=True)
                try:
                    code = child.wait(timeout=max(1, deadline - time.time()) + 60)
                except subprocess.TimeoutExpired:
                    os.killpg(child.pid, signal.SIGTERM)
                    try:
                        child.wait(timeout=15)
                    except subprocess.TimeoutExpired:
                        os.killpg(child.pid, signal.SIGKILL)
                        child.wait()
                    wait_timed_out = True
                    code = child.returncode
            report['runtimeExitCode'] = code
            terminal = None
            if graph_id and (wait_timed_out or code != 0):
                terminal = graph_worker_terminal(graph_plan['admissionRoot'], graph_id, repository, work)
                report['workerOutcome'] = 'terminal' if terminal is not None else 'indeterminate'
                if terminal is not None:
                    report['workerExitCode'] = terminal['exitCode']
            event(f'OpenClaw turn finished with exit {code}')
            for trace in worker_logdir.glob('compute-*.json'):
                try:
                    record = json.loads(trace.read_text())
                except (OSError, ValueError):
                    if not wait_timed_out:
                        raise
                    continue
                if wait_timed_out and not isinstance(record, dict):
                    continue
                report['compute'].append(public_compute(record))
            agent_report = None
            if result_file.exists():
                try:
                    if result_file.stat().st_size > 200000:
                        raise ValueError('Completion evidence exceeds size limit')
                    agent_report = validate_report(json.loads(result_file.read_text()))
                except (OSError, ValueError, RecursionError):
                    if not wait_timed_out:
                        raise
                    report['warnings'].append('Interrupted completion report was unreadable; private file retained.')
                if agent_report is not None:
                    for key in ['majorActions', 'tests', 'deployment', 'warnings', 'nextActions', 'completionState']:
                        if key in agent_report:
                            report[key] = safe_json(agent_report[key])
            else:
                report['warnings'].append('Agent did not produce the required structured completion report.')
            incomplete = agent_report is not None and agent_report.get('completionState') == 'in_progress'
            completed_call = code == 0 and not wait_timed_out
            if graph_id and (completed_call or (terminal is not None and incomplete)):
                expected = graph_call_evidence(Path(graph_plan['admissionRoot']), graph_id, graph_model, repository, work)
                if expected is None and completed_call:
                    raise RuntimeError('Missing or mismatched host graph call evidence for the scheduled dispatch')
                matching_terminal = terminal is not None and expected is not None and all(
                    terminal.get(key) == value for key, value in expected.items())
                if expected is not None and incomplete and (completed_call or matching_terminal):
                    bundle = worker_logdir / 'worker.bundle'
                    evidence = logdir / 'fleet-completion.json'
                    atomic_json(evidence, agent_report)
                    request = logdir / 'graph-retain.json'
                    state_path = Path(graph_plan['stateRoot']) / f'{graph_id}.json'
                    atomic_json(request, {
                        'statePath': str(state_path), 'checkout': str(work), 'repoId': repository,
                        'runId': graph_id, 'checkpointId': expected['checkpointId'], 'evidencePath': str(evidence),
                        'bundlePresent': bundle.exists() or bundle.is_symlink(), 'coordinatorInterrupted': not completed_call,
                    })
                    try:
                        receipt = json.loads(command([*graph_runner, 'retain', str(request)], work, timeout=30))
                        report['retainedContext'] = {**receipt, 'statePath': str(state_path),
                                                     'checkout': str(work), 'evidencePath': str(evidence)}
                        event('Recorded a context checkpoint for the retained incomplete graph task')
                    except (OSError, ValueError, RuntimeError, subprocess.SubprocessError):
                        report['warnings'].append('Context checkpoint unavailable; incomplete report remains retained.')
                    if completed_call:
                        raise RuntimeError('Agent completion evidence remains in progress; no publication')
            if wait_timed_out:
                raise RuntimeError('Agent exceeded turn deadline; retained worktree for next-state recovery')
            if graph_id and completed_call:
                bundle = worker_logdir / 'worker.bundle'
                if bundle.exists() or bundle.is_symlink():
                    candidate = work.with_name(work.name + '-verified')
                    request = logdir / 'graph-reconcile.json'
                    atomic_json(request, {'editCheckout': str(work), 'worktree': str(candidate), 'baseCommit': base,
                                          'bundle': str(bundle), 'ownedPaths': graph_plan['ownedPaths']})
                    receipt = json.loads(command([*graph_runner, 'reconcile', str(request)], work, timeout=120))
                    report['retainedWorkerCheckout'] = str(work)
                    work = candidate
                    tested = receipt['integratedCommit']
                    for check in graph_plan['checks']:
                        command(check, work, timeout=300)
                    if command(['git', 'rev-parse', 'HEAD'], work) != tested:
                        raise RuntimeError('Graph bundle candidate changed during verification')
                    report['bundleVerification'] = {'testedCommit': tested, 'checks': graph_plan['checks']}
                    event('Verified graph worker bundle in a separate clean worktree')
            result = command(['git', 'rev-parse', '--verify', 'HEAD^{commit}'], work)
            report['resultCommit'] = result
            if report.get('bundleVerification', {}).get('testedCommit', result) != result:
                raise RuntimeError('Graph bundle candidate changed after verification')
            paths = subprocess.run(['git', 'diff', '--name-only', '-z', base, result, '--'], cwd=work,
                                   capture_output=True, check=True, timeout=60).stdout
            report['files'] = [name.decode('utf-8', errors='backslashreplace') for name in paths.split(b'\0') if name]
            dirty = command(['git', 'status', '--porcelain', '--untracked-files=all'], work)
            if code:
                matching_compute = [item for item in report['compute']
                                    if isinstance(item, dict) and item.get('runId') == run_id]
                if len(matching_compute) == 1 and matching_compute[0].get('exitCode') == 124:
                    raise RuntimeError(f'OpenClaw backend exceeded the turn deadline; '
                                       f'outer exit {code}; private diagnostics retained in {logdir}')
                raise RuntimeError(f'OpenClaw failed with exit {code}; private diagnostics retained in {logdir}')
            if agent_report is None:
                raise RuntimeError('Missing agent completion evidence; execution is incomplete')
            if agent_report.get('completionState') == 'in_progress':
                raise RuntimeError('Agent completion evidence remains in progress; no publication')
            if dirty:
                raise RuntimeError('Agent left uncommitted changes; retained worktree, no automatic git add/reset')
            if any(
                re.sub(r'[\s-]+', '_', test['status'].strip().casefold()) in
                ('fail', 'failed', 'failure', 'error', 'timed_out', 'timeout', 'canceled', 'cancelled')
                or ('exit_code' in test and test['exit_code'] != test.get('expected_exit_code', 0))
                for test in report['tests']
            ):
                raise RuntimeError('Completion evidence reports failing checks; no publication')
            if not report['files'] and not any(item.strip() for item in report['majorActions']):
                report['failureCategory'] = 'no-op'
                raise RuntimeError('No-op: no changed paths or meaningful action recorded; no publication')
            if result != base:
                if subprocess.run(['git', 'merge-base', '--is-ancestor', base, result], cwd=work,
                                  capture_output=True, timeout=60).returncode:
                    raise RuntimeError('Commit lineage violation: result does not descend from base')
                if command(['git', 'rev-parse', 'HEAD'], work) != result:
                    raise RuntimeError('Candidate changed before publication')
                report['publication'] = 'unverified'
                event('Attempting a fast-forward push of the recorded candidate')
                command(['git', 'push', 'origin', f'{result}:refs/heads/main'], work, timeout=180)
                observed = command(['git', 'ls-remote', '--exit-code', '--refs', 'origin', 'refs/heads/main'],
                                   work, timeout=60)
                match = re.fullmatch(r'([0-9a-f]{40}|[0-9a-f]{64})\trefs/heads/main', observed)
                if match:
                    report['observedMain'] = match[1]
                if report.get('observedMain') != result:
                    raise RuntimeError('Push outcome uncertain: remote main did not confirm the recorded candidate')
                report['publication'] = 'verified'
                event('Remote main confirmed the recorded candidate')
            else:
                report['publication'] = 'unchanged'
            if command(['git', 'rev-parse', 'HEAD'], work) != result:
                raise RuntimeError('Worktree HEAD changed during publication; retained for review')
            if command(['git', 'status', '--porcelain', '--untracked-files=all'], work):
                raise RuntimeError('Uncommitted changes appeared during publication; retained for review')
            if (work / '.gitmodules').exists():
                report['warnings'].append('Clean submodule worktree retained: inspect submodule state before manual cleanup.')
                event('Worktree retained for submodule inspection')
            else:
                try:
                    command(['git', 'worktree', 'remove', str(work)], repo)
                except (RuntimeError, OSError, subprocess.SubprocessError):
                    report['warnings'].append('Worktree cleanup could not be confirmed. Inspect local state before removal.')
                    event('Worktree cleanup unconfirmed')
                else:
                    event('Worktree cleaned; repository state remains in Git')
            report['status'] = 'success'
    except Exception as error:
        report['status'] = 'failure'
        report.setdefault('failureCategory', category(error))
        report['failureFingerprint'] = hashlib.sha256((report['failureCategory'] + ':' + re.sub(r'\d+', '#', scrub(error))).encode()).hexdigest()[:16]
        report['failures'].append(scrub(error))
        if report['publication'] == 'unverified':
            report['nextActions'].append('Compare the recorded commit with remote main and its history before retrying.')
        elif report['publication'] == 'verified':
            report['nextActions'].append('Main was verified. Inspect the retained worktree separately before any further push.')
        elif report.get('workerOutcome') == 'indeterminate':
            report['nextActions'].append('Reconcile the original graph admission and worker outcome before authorizing another dispatch.')
        else:
            report['nextActions'].append('Inspect actual git/worktree state and this run before continuing; no queued execution state is required.')
        event('Run failed; retained evidence and any unfinished worktree')
    finally:
        receipts = collect_rtk_receipts(worker_logdir, graph_id or run_id, graph_worker=graph_id is not None)
        if receipts:
            report['rtkReceipts'] = receipts
        report['endedAt'] = now()
        report['durationSeconds'] = round(time.monotonic() - started, 2)
        atomic_json(logdir / 'run.json', report)
        atomic_json(output / 'run.json', report)
        summary = markdown(report)
        (output / 'summary.md').write_text(summary)
        (logdir / 'summary.md').write_text(summary)
        if os.environ.get('GITHUB_STEP_SUMMARY'):
            with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as f:
                f.write(summary)
    print(json.dumps({'runId': run_id, 'status': report['status'], 'report': str(output / 'run.json')}))
    return 0 if report['status'] == 'success' else 1


def index():
    database = AI / 'state/search.sqlite'
    database.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(database) as db:
        db.execute('CREATE VIRTUAL TABLE IF NOT EXISTS documents USING fts5(path UNINDEXED, content)')
        db.execute('DELETE FROM documents')
        sources = list(ROOT.rglob('*.md')) + list((AI / 'logs').glob('*/summary.md'))
        for repo in manifest()['projects']:
            directory = AI / 'repos' / repo['repository'].split('/')[-1]
            sources += [p for pattern in ['AGENTS.md', 'CLAUDE.md', 'docs/**/*.md', '.claude/run-the-loop/*.md'] for p in directory.glob(pattern)]
        for source in sources:
            if '.git' in source.parts or 'node_modules' in source.parts or source.stat().st_size > 300000:
                continue
            db.execute('INSERT INTO documents VALUES (?,?)', (str(source), scrub(source.read_text(errors='replace'))))
        print(json.dumps({'indexed': db.execute('SELECT count(*) FROM documents').fetchone()[0], 'database': str(database), 'canonical': False}))


def search(query):
    # Phrase tokens are escaped; users cannot inject arbitrary MATCH syntax.
    term = ' AND '.join('"' + word.replace('"', '""') + '"' for word in query.split())
    if not term:
        return []
    with sqlite3.connect(AI / 'state/search.sqlite') as db:
        return [{'path': p, 'excerpt': s} for p, s in db.execute(
            'SELECT path, snippet(documents,1,"",""," … ",32) FROM documents WHERE documents MATCH ? ORDER BY rank LIMIT 20', (term,))]


def main():
    p = argparse.ArgumentParser()
    commands = p.add_subparsers(dest='action', required=True)
    r = commands.add_parser('run')
    r.add_argument('--repository', required=True)
    r.add_argument('--output')
    r.add_argument('--message')
    r.add_argument('--timeout', type=int, default=3600)
    r.add_argument('--runtime', choices=RUNTIMES)
    r.add_argument('--graph-plan', type=Path)
    graph = commands.add_parser('dispatch-graph', help='Submit a prepared coordinator graph dispatch')
    graph.add_argument('--request', type=Path, required=True)
    commands.add_parser('index')
    s = commands.add_parser('search')
    s.add_argument('query')
    a = p.parse_args()
    if a.action == 'run':
        graph_plan = json.loads(a.graph_plan.read_text()) if a.graph_plan else None
        sys.exit(run(a.repository, a.output, a.message, a.timeout, a.runtime, graph_plan))
    if a.action == 'dispatch-graph':
        sys.exit(subprocess.call(['node', str(ROOT / 'control-plane/openclaw-fleet/graph-dispatch.mjs'),
                                  str(a.request.resolve())]))
    if a.action == 'index':
        index()
    if a.action == 'search':
        print(json.dumps(search(a.query), indent=2))


if __name__ == '__main__':
    main()
