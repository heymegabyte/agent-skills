#!/usr/bin/env python3
"""Exercise staged local context tools with a disposable runner fixture."""
import argparse
import json
import os
import platform
from pathlib import Path
import runpy
import select
import shlex
import shutil
import subprocess
import tempfile
import time

from rtk_artifacts import Artifacts
from rtk_output import present


def probe_rtk(receipt, readiness, checkout, execute):
    receipt['stage'] = 'rtk-provenance'
    binary = json.loads(readiness.read_text())['binary']
    if binary['state'] != 'installed' or binary.get('edition') != 'rtk-oss':
        raise ValueError('Pinned RTK executable is unavailable')
    executable = Path(binary['path'])
    if not executable.is_absolute():
        raise ValueError('RTK executable path must be absolute')
    receipt['stage'] = 'rtk-search'
    fixture = checkout / 'diagnostics.txt'
    marker = 'runner concealed diagnostic café'
    lines = [f'RTK fixture row {row:03} with retained context' for row in range(1, 261)]
    lines[129] = 'RTK fixture ' + marker
    fixture.write_bytes(('\n'.join(lines) + '\n').encode())
    argv = ('rg', '-nH', '--', 'RTK fixture', fixture.name)
    raw = execute(*argv, text=False)
    receipt['stage'] = 'rtk-recovery'
    store = Artifacts(checkout.parent / 'recovery')
    references = []

    def retain(data):
        reference = store.retain(data)
        references.append(reference)
        return reference

    started = time.monotonic()
    preview, classification = present(shlex.join(argv), raw, exit_code=0,
                                      truncated=False, binary=executable, retain=retain)
    if (classification != 'filtered' or len(references) != 1 or not 0 < len(preview) < len(raw)
            or marker.encode() not in raw or marker.encode() in preview or store.recover(references[0]) != raw):
        raise ValueError('RTK presentation or exact recovery failed')
    return {'state': 'verified', 'version': binary['version'], 'rawBytes': len(raw),
            'presentedBytes': len(preview), 'recoveryExact': True,
            'presentationMs': round((time.monotonic() - started) * 1000)}


def probe(receipt, rtk_readiness=None):
    receipt['stage'] = 'staged-runtime'
    pins = runpy.run_path(str(Path(__file__).resolve().parents[1] / 'bootstrap/stage-context-tools.py'))
    prefix = Path.home() / '.local/share/emdash-context-tools'
    cbm_version = pins['CBM_VERSION']
    context_version = pins['CONTEXT_VERSION']
    _, cbm_digest = pins['CBM_ARTIFACTS'][(platform.system(), platform.machine())]
    cbm = prefix / f'codebase-memory-{cbm_version}-{cbm_digest[:16]}/codebase-memory-mcp'
    context = prefix / f"context-mode-{context_version}-{pins['CONTEXT_SHA256'][:16]}/server.mjs"
    node = shutil.which('node')
    if not node or not cbm.is_file() or not context.is_file():
        raise ValueError('Staged context runtime is unavailable')

    # macOS's default temporary path can exceed the Unix socket path limit.
    temp_parent = '/private/tmp' if platform.system() == 'Darwin' else None
    with tempfile.TemporaryDirectory(prefix='runner-context-', dir=temp_parent) as temporary:
        root = Path(temporary)
        home = root / 'home'
        home.mkdir()
        checkout = root / 'checkout'
        checkout.mkdir()
        env = {'HOME': str(home), 'PATH': os.environ['PATH'], 'XDG_CACHE_HOME': str(home),
               'XDG_CONFIG_HOME': str(home), 'XDG_DATA_HOME': str(home)}

        # CBM coordinates per account unless the fixture also isolates its daemon endpoint.
        graph_env = {**env, 'CBM_RUNTIME_DIR': str(root)}

        def execute(*argv, command_env=env, text=True):
            return subprocess.run(argv, cwd=checkout, env=command_env, timeout=25, check=True,
                                  capture_output=True, text=text).stdout

        def graph(tool, arguments):
            return json.loads(execute(str(cbm), 'cli', '--quiet', '--json', tool, json.dumps(arguments),
                                      command_env=graph_env))

        receipt['stage'] = 'fixture-git'
        execute('git', 'init', '-q')
        (checkout / 'marker.ts').write_text('export function runnerContextMarker() { return 42; }\n')
        execute('git', 'add', 'marker.ts')
        execute('git', '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-qm', 'fixture')
        receipt['stage'] = 'graph-index'
        indexed = graph('index_repository', {'repo_path': str(checkout), 'name': 'runner_probe', 'mode': 'fast'})
        if indexed.get('structuredContent', {}).get('status') != 'indexed':
            raise ValueError('Codebase Memory did not index the fixture')
        receipt['stage'] = 'graph-search'
        reply = graph('search_graph', {'project': 'runner_probe', 'name_pattern': 'runnerContextMarker', 'limit': 5, 'format': 'json'})
        if reply.get('isError') or 'runnerContextMarker' not in json.dumps(reply.get('structuredContent')):
            raise ValueError('Codebase Memory did not return the fixture symbol')

        requests = [
            {'id': 1, 'method': 'initialize', 'params': {'protocolVersion': '2025-03-26',
                                                        'capabilities': {}, 'clientInfo': {'name': 'runner-probe', 'version': '1'}}},
            {'method': 'notifications/initialized'},
            {'id': 2, 'method': 'tools/call', 'params': {'name': 'ctx_stats', 'arguments': {}}},
        ]
        receipt['stage'] = 'context-launch'
        server = subprocess.Popen([node, str(context), '--agent', 'codex'], cwd=checkout, env=env, stdin=subprocess.PIPE,
                                  stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
        try:
            deadline = time.monotonic() + 25
            buffer = b''

            def exchange(payload, response_id):
                nonlocal buffer
                server.stdin.write(b''.join((json.dumps({'jsonrpc': '2.0', **request}) + '\n').encode()
                                            for request in payload))
                server.stdin.flush()
                while time.monotonic() < deadline:
                    while b'\n' in buffer:
                        line, buffer = buffer.split(b'\n', 1)
                        reply = json.loads(line)
                        if reply.get('id') == response_id:
                            return reply.get('result')
                    ready, _, _ = select.select([server.stdout], [], [], max(0, deadline - time.monotonic()))
                    if not ready:
                        break
                    chunk = os.read(server.stdout.fileno(), 16384)
                    if not chunk:
                        break
                    buffer += chunk
                    if len(buffer) > 1024 * 1024:
                        raise ValueError('Context Mode emitted an oversized response')
                raise ValueError('Context Mode response unavailable')

            receipt['stage'] = 'context-initialize'
            if not exchange(requests[:1], 1):
                raise ValueError('Context Mode did not initialize')
            receipt['stage'] = 'context-stats'
            stats = exchange(requests[1:], 2)
        finally:
            server.terminate()
            try:
                server.wait(timeout=3)
            except subprocess.TimeoutExpired:
                server.kill()
                server.wait()
        if not stats or stats.get('isError') or not stats.get('content'):
            raise ValueError('Context Mode did not return ctx_stats')
        rtk = probe_rtk(receipt, rtk_readiness, checkout, execute) if rtk_readiness is not None else None
    return {'state': 'verified', **({'rtk': rtk} if rtk is not None else {}), 'codebaseMemory': cbm_version, 'contextMode': context_version,
            'graphCall': 'search_graph', 'contextCall': 'ctx_stats'}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--rtk-readiness', type=Path)
    args = parser.parse_args()
    receipt = {'state': 'degraded', 'reason': 'Local context tool execution could not be verified'}
    try:
        print(json.dumps(probe(receipt, args.rtk_readiness)))
    except (OSError, ValueError, KeyError, subprocess.SubprocessError) as error:
        receipt['errorType'] = type(error).__name__
        if isinstance(error, subprocess.CalledProcessError):
            receipt['exitCode'] = error.returncode
        print(json.dumps(receipt))
        raise SystemExit(1)
