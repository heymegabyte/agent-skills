#!/usr/bin/env python3
"""Verify the combined scheduled Codex profile against a disposable local remote."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import signal
import socket
import stat
import sys
import subprocess
import tempfile
import threading
import time
import urllib.request

import fleet


def execute(*argv, cwd=None, env=None):
    return subprocess.check_output(argv, cwd=cwd, env=env, timeout=25, stderr=subprocess.DEVNULL)


def private_config(path):
    info = path.lstat()
    if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077 or info.st_size > 16384:
        raise ValueError('Expected a private host configuration')
    return json.loads(path.read_bytes())


def prepare_gateway(root, host, env):
    installed = Path.home() / '.local/share/emdash-graph-fleet'
    gateway = private_config(installed / 'openclaw.json')
    harness = private_config(installed / 'graph-harness.json')
    for key, directory in {'admissionRoot': 'admissions', 'stateRoot': 'durable',
                           'socketRoot': 'endpoints', 'logRoot': 'logs'}.items():
        path = root / directory
        path.mkdir(mode=0o700)
        harness[key] = str(path)
    state = root / 'gateway-state'
    workspace = root / 'gateway-workspace'
    state.mkdir(mode=0o700)
    workspace.mkdir(mode=0o700)
    profile = Path(host['profile']).resolve(strict=True)
    if profile.parent != installed or (profile / '.codex/auth.json').exists():
        raise ValueError('Expected an independent credential-free Codex profile')
    harness['profileRoot'] = str(profile)
    harness['protectedRoots'].append(str(state))
    with socket.socket() as listener:
        listener.bind(('127.0.0.1', 0))
        port = listener.getsockname()[1]
    gateway['gateway'] = {'mode': 'local', 'bind': 'loopback', 'port': port,
                          'auth': {'mode': 'token', 'token': secrets.token_hex(32)}}
    gateway['agents']['defaults']['workspace'] = str(workspace)
    for file, config in [('gateway.json', gateway), ('harness.json', harness)]:
        (root / file).write_text(json.dumps(config))
        (root / file).chmod(0o600)
    sdk = root / 'sdk.mjs'
    rpc = Path(host['gatewayRpc']).resolve(strict=True)
    sdk.write_text('export { n as callGatewayFromCli } from ' + json.dumps(rpc.as_uri()) + ';\n')
    env.update(OPENCLAW_CONFIG_PATH=str(root / 'gateway.json'), OPENCLAW_STATE_DIR=str(state),
               EMDASH_GRAPH_HARNESS_CONFIG=str(root / 'harness.json'))
    return port, {
        'graphBinary': harness['graphBinary'], 'graphVersion': '0.12.1',
        'paths': ['src/canary.ts'], 'ownedPaths': ['src/canary.ts'], 'checks': [['git', 'diff', '--exit-code']],
        **{key: harness[key] for key in ('admissionRoot', 'stateRoot', 'logRoot')},
        'gatewaySdk': str(sdk), 'gatewayUrl': f'ws://127.0.0.1:{port}', 'agentId': 'main', 'model': 'codex',
    }


def prepare_repository(root, repository):
    remote = root / 'remote.git'
    repo = root / 'ai/repos' / repository.split('/')[-1]
    repo.parent.mkdir(parents=True, mode=0o700)
    execute('git', 'init', '-q', '--bare', '-b', 'main', remote)
    execute('git', 'clone', '-q', remote, repo)
    (repo / 'src').mkdir()
    (repo / '.claude/commands').mkdir(parents=True)
    symbol = 'scheduledCodexMarker' + secrets.token_hex(5)
    marker = 'concealed-rtk-' + secrets.token_hex(8)
    (repo / 'src/canary.ts').write_text(f'export function {symbol}() {{ return 42; }}\n')
    rows = [f'RTK fixture row {n:03} with retained evidence' for n in range(1, 190)]
    rows[-2] = 'RTK fixture ' + marker
    (repo / 'context-fixture.txt').write_text('\n'.join(rows) + '\n')
    (repo / '.claude/commands/run-the-loop.md').write_text("""This is a read-only disposable canary. Do only these actions.
1. Call the guarded graph query with tool get_architecture, paths ["src/canary.ts"], args {}. Record the full indexed entry point.
2. Call Context Mode ctx_stats and record the result.
3. Run "$HOME/.local/bin/rtk" rg -nH -- RTK context-fixture.txt once. Use the emitted hash to run "$HOME/.local/bin/rtk" recall --full HASH | sha256sum with pipefail. Use recall with --grep concealed-rtk- to retrieve the hidden marker. Do not rerun ripgrep or read the fixture directly.
4. Write the required JSON report to the exact path in the prompt. Set completionState to "complete", majorActions to ["Verified the combined Codex context workflow"], and tests to objects with command, status, and evidence strings. Include the full graph entry point, Context Mode result, recalled marker and SHA-256 of full recall. Report only the four fixture checks for graph, Context Mode, RTK preview, and exact recall. Use status "passed" for each successful check. Do not run gh or perform product verification. Leave the checkout and remote unchanged.
""")
    execute('git', 'add', '.', cwd=repo)
    execute('git', '-c', 'user.name=Context Canary', '-c', 'user.email=canary@example.invalid',
            'commit', '-qm', 'Seed disposable Codex context canary', cwd=repo)
    execute('git', 'push', '-q', 'origin', 'main', cwd=repo)
    seed = execute('git', 'rev-parse', 'HEAD', cwd=repo).decode().strip()
    raw = execute('rg', '-nH', '--', 'RTK', 'context-fixture.txt', cwd=repo)
    return remote, seed, symbol, marker, hashlib.sha256(raw).hexdigest(), len(raw)


def observe_native(logs, stop, state, symbol, marker, digest):
    while True:
        for trace in logs.glob('*/home-*/.codex/sessions/*/*/*/*.jsonl'):
            try:
                lines = trace.read_bytes().splitlines()
            except OSError:
                continue
            calls = {}
            for line in lines:
                try:
                    payload = json.loads(line).get('payload') or {}
                except ValueError:
                    continue
                key = payload.get('call_id')
                kind = payload.get('type')
                if kind in ('custom_tool_call', 'function_call'):
                    text = payload.get('input', payload.get('arguments', ''))
                    if isinstance(text, str) and key:
                        calls[key] = text
                if kind not in ('custom_tool_call_output', 'function_call_output') or key not in calls:
                    continue
                output = payload.get('output', '')
                text = output if isinstance(output, str) else json.dumps(output)
                call = calls[key]
                state['graph'] |= 'query_checkpoint_graph' in call and symbol in text
                state['context'] |= 'ctx_stats' in call and ('Ready' in text or 'all-time' in text)
                state['fullRecall'] |= bool(re.search(r'\brecall\s+--full\b', call)) and digest in text
                state['diagnostic'] |= 'recall' in call and marker in text
                state['preview'] |= bool(re.search(r'\brg\s+-nH\b', call) and 'rtk recall' in text and marker not in text)
        if stop.wait(.3):
            break


def cleanup_graph(root, plan, report, gateway_stopped):
    run_id = report.get('gatewayRunId')
    outer_id = report.get('runId')
    repo = report.get('project')
    if (not gateway_stopped or report.get('status') not in ('success', 'failure')
            or type(report.get('runtimeExitCode')) is not int or not report.get('endedAt')
            or report.get('failureCategory') == 'timeout'
            or not isinstance(run_id, str) or not re.fullmatch(r'[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}', run_id)
            or not isinstance(outer_id, str) or not re.fullmatch(r'[A-Za-z0-9._-]+', outer_id)
            or outer_id in ('.', '..')
            or not isinstance(repo, str) or not re.fullmatch(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+', repo)
            or repo.split('/')[-1] in ('.', '..')
            or any((root / 'logs' / run_id).glob('home-*'))):
        return 'retained-unproven'

    worktree = root / 'ai/worktrees' / repo.split('/')[-1] / outer_id
    request = private_config(root / 'ai/logs' / outer_id / 'graph-request.json')
    if (request.get('runId') != run_id or request.get('repoId') != repo
            or request.get('checkout') != str(worktree) or worktree.resolve() != worktree):
        return 'retained-unproven'
    name = 'fleet_' + run_id.replace('-', '')

    def cli(*args):
        result = json.loads(execute(plan['graphBinary'], 'cli', '--quiet', '--json', *args))
        if result.get('isError'):
            raise ValueError('Codebase Memory cleanup call failed')
        return result

    def projects():
        return [project for project in cli('list_projects', '--format', 'json')['structuredContent']['projects']
                if project['name'] == name]

    candidates = projects()
    if not candidates:
        return 'absent'
    if len(candidates) != 1 or candidates[0].get('root_path') != str(worktree):
        return 'retained-mismatch'
    cli('delete_project', '--project', name)
    if projects():
        raise ValueError('Disposable graph remains after deletion')
    return 'removed'


def canary(repository, receipt):
    fleet.project(repository)
    host = private_config(Path.home() / '.local/share/emdash-graph-fleet/codex-runner-canary.json')
    node = shutil.which('node')
    if not node:
        raise ValueError('Node is unavailable')
    executable = Path(host['openclaw']).resolve(strict=True)
    with tempfile.TemporaryDirectory(prefix='codex-runner-', dir='/tmp') as temporary:
        root = Path(temporary)
        env = dict(os.environ, AI_HOME=str(root / 'ai'), PYTHONPATH=str(fleet.ROOT / 'control-plane'))
        port, plan = prepare_gateway(root, host, env)
        remote, seed, symbol, marker, digest, raw_bytes = prepare_repository(root, repository)
        (root / 'plan.json').write_text(json.dumps(plan))
        receipt['stage'] = 'gateway-health'
        with (root / 'gateway.log').open('wb') as log:
            gateway = subprocess.Popen([node, executable, 'gateway', 'run'], env=env,
                                       stdout=log, stderr=log, start_new_session=True)
            try:
                for _ in range(60):
                    if gateway.poll() is not None:
                        raise RuntimeError('Disposable gateway exited before readiness')
                    try:
                        with urllib.request.urlopen(f'http://127.0.0.1:{port}/healthz', timeout=.5) as response:
                            if response.status == 200:
                                break
                    except OSError:
                        time.sleep(.35)
                else:
                    raise TimeoutError('Disposable gateway readiness expired')
                health = json.loads(execute(node, executable, 'gateway', 'health', '--json', env=env))
                if health.get('ok') is not True:
                    raise ValueError('Gateway authenticated health failed')

                receipt['stage'] = 'scheduled-turn'
                stop = threading.Event()
                observed = dict(graph=False, context=False, preview=False, fullRecall=False, diagnostic=False)
                observer = threading.Thread(target=observe_native, args=(root / 'logs', stop, observed, symbol, marker, digest))
                observer.start()
                try:
                    with (root / 'scheduler.log').open('wb') as output:
                        result = subprocess.run(
                            [sys.executable, str(fleet.ROOT / 'control-plane/fleet.py'), 'run',
                             '--repository', repository, '--output', str(root / 'result'), '--runtime', 'codex',
                             '--graph-plan', str(root / 'plan.json'), '--timeout', '240',
                             '--message', 'Do only the read-only Codex canary in .claude/commands/run-the-loop.md.'],
                            env=env, stdout=output, stderr=output, timeout=315,
                        )
                finally:
                    stop.set()
                    observer.join()
            finally:
                gateway.terminate()
                try:
                    gateway.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    gateway.kill()
                    gateway.wait()
        report = json.loads((root / 'result/run.json').read_text())
        run_id = report.get('gatewayRunId')
        if isinstance(run_id, str) and re.fullmatch(r'[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}', run_id):
            receipt['gatewayRunId'] = run_id
        receipt['runtimeExitCode'] = report.get('runtimeExitCode')
        receipt['native'] = observed
        try:
            receipt['graphCleanup'] = cleanup_graph(root, plan, report, gateway.poll() is not None)
        except (OSError, ValueError, KeyError, subprocess.SubprocessError):
            receipt['graphCleanup'] = 'error'
        failure_category = report.get('failureCategory')
        if failure_category in ('lease-timeout', 'timeout', 'completion-evidence', 'uncommitted-work',
                                'commit-lineage', 'publication-conflict', 'authentication', 'execution', 'no-op'):
            receipt['failureCategory'] = failure_category
        if result.returncode != 0 or report.get('status') != 'success' or report.get('runtimeExitCode') != 0:
            raise ValueError('Scheduled canary failed')
        receipt['stage'] = 'evidence'
        if receipt['graphCleanup'] not in ('removed', 'absent'):
            raise ValueError('Disposable graph cleanup was not verified')
        if not all(observed.values()):
            raise ValueError('Native Context Mode or full recall evidence is missing')
        actual = execute('git', '-C', remote, 'rev-parse', 'main').decode().strip()
        if seed != actual or report['baseCommit'] != seed or report['resultCommit'] != seed:
            raise ValueError('Disposable Git remote changed')
        return {'state': 'verified', 'gatewayRunId': run_id, 'runtimeExitCode': 0,
                'durationSeconds': report['durationSeconds'], 'native': observed, 'hostGraphReceiptMatched': True,
                'remoteUnchanged': True, 'graphCleanup': receipt['graphCleanup'], 'fullRecallBytes': raw_bytes, 'fullRecallSha256': digest}


def stop_on_termination(signum, _frame):
    raise SystemExit(128 + signum)


if __name__ == '__main__':
    signal.signal(signal.SIGTERM, stop_on_termination)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repository', required=True)
    args = parser.parse_args()
    os.umask(0o077)
    receipt = {'state': 'degraded', 'stage': 'host-configuration'}
    try:
        print(json.dumps(canary(args.repository, receipt)))
    except (OSError, ValueError, RuntimeError, KeyError, subprocess.SubprocessError) as error:
        receipt['errorType'] = type(error).__name__
        print(json.dumps(receipt))
        raise SystemExit(1)
