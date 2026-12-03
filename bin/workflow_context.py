"""Index and retrieve a bounded evidence slice through a private Context Mode session."""

import asyncio
from contextlib import suppress
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
from urllib.parse import unquote


DEFAULT_SERVER = Path.home() / '.local' / 'share' / 'emdash-context-tools' / 'context-mode-2.2.4-4f77b4f6b398db60' / 'server.mjs'


def stop_process_group(pid):
    with suppress(ProcessLookupError):
        os.killpg(pid, signal.SIGKILL)


def capture_command(argv, workspace, stream, timeout):
    with subprocess.Popen(argv, cwd=workspace, stdin=subprocess.DEVNULL, stdout=stream,
                          stderr=subprocess.STDOUT, start_new_session=True) as child:
        try:
            status = child.wait(timeout=timeout)
            return status if status >= 0 else 128 - status
        finally:
            stop_process_group(child.pid)
            child.wait()


async def index_and_search(server, workspace, state, source, content, queries, *, file_path=None):
    worker = await asyncio.create_subprocess_exec(
        'node', str(server), '--agent', 'codex', cwd=workspace,
        env={**os.environ, 'CONTEXT_MODE_DATA_DIR': str(state)},
        stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.DEVNULL, start_new_session=True,
    )

    async def request(method, params=None, identifier=None):
        event = {'jsonrpc': '2.0', 'method': method}
        if identifier is not None:
            event.update(id=identifier, params=params)
        worker.stdin.write(json.dumps(event).encode() + b'\n')
        await worker.stdin.drain()
        if identifier is None:
            return
        while line := await worker.stdout.readline():
            reply = json.loads(line)
            if reply.get('id') == identifier:
                result = reply.get('result')
                if not isinstance(result, dict) or result.get('isError'):
                    raise RuntimeError(f'Context Mode request failed: {method}')
                return result
        raise RuntimeError('Context Mode closed the MCP session')

    try:
        await request('initialize', {'protocolVersion': '2025-03-26', 'capabilities': {},
                                      'clientInfo': {'name': 'workflow-context', 'version': '1'}}, 1)
        await request('notifications/initialized')
        artifact = {'path': str(file_path)} if file_path is not None else {'content': content}
        await request('tools/call', {'name': 'ctx_index', 'arguments': {'source': source, **artifact}}, 2)
        excerpts = []
        for identifier, query in enumerate(queries, 3):
            result = await request('tools/call', {'name': 'ctx_search', 'arguments': {
                'scope': 'session', 'source': source, 'queries': [query],
            }}, identifier)
            excerpts.append('\n'.join(item['text'] for item in result.get('content', []) if isinstance(item.get('text'), str)))
        return excerpts
    finally:
        worker.stdin.close()
        try:
            await asyncio.wait_for(worker.wait(), 2)
        finally:
            stop_process_group(worker.pid)
            await worker.wait()


def inspect_file(file_path, workspace, state, server, queries):
    if isinstance(queries, str):
        queries = [queries]
    size = file_path.stat().st_size
    try:
        if not server.is_file():
            raise OSError('Context Mode server unavailable')
        excerpts = asyncio.run(asyncio.wait_for(index_and_search(
            server.resolve(), file_path.parent, state, file_path.name, None, queries, file_path=Path(file_path.name),
        ), 30))
        if not all(excerpt.strip() for excerpt in excerpts):
            raise ValueError('Context Mode returned no evidence')
        if len(queries) == 1:
            return {'route': 'context_mode', 'bytes': size, 'excerpt': excerpts[0][:4096]}
        return {'route': 'context_mode', 'bytes': size, 'matches': [
            {'query': query, 'excerpt': excerpt[:2048]} for query, excerpt in zip(queries, excerpts)
        ]}
    except (OSError, RuntimeError, ValueError, asyncio.TimeoutError):
        publisher = Path(__file__).with_name('workflow-fallback.py')
        subprocess.run([sys.executable, publisher, 'context_mode', 'bounded_read',
                        'Context Mode could not retrieve the scoped artifact', '--workspace', workspace],
                       check=True, stdout=sys.stderr, timeout=10)
        with file_path.open('rb') as stream:
            stream.seek(max(0, size - 4096))
            excerpt = stream.read(4096).decode(errors='replace')
        return {'route': 'bounded_read', 'bytes': size, 'excerpt': excerpt}


def first_diagnostic(file_path, workspace):
    """Extract bounded fields from a failure or the first unified diff hunk."""
    diagnostic = {}
    pending_message = False
    diff_path = None
    traceback_location = None
    in_traceback = False

    def relative_location(name):
        with suppress(OSError, RuntimeError, ValueError):
            candidate = Path(name).resolve()
            if candidate.is_relative_to(workspace):
                return str(candidate.relative_to(workspace))
        return None

    with file_path.open('rb') as stream:
        while raw := stream.readline(4096):
            if len(raw) == 4096 and not raw.endswith(b'\n'):
                # Ignore one oversized line without retaining it or parsing its continuation.
                while raw and not raw.endswith(b'\n'):
                    raw = stream.readline(4096)
                continue
            line = raw.decode(errors='replace').strip()
            if line == 'Traceback (most recent call last):':
                in_traceback = True
                traceback_location = None
            if in_traceback:
                frame = re.match(r'^File "(.+)", line (\d+)', line)
                if frame and (path := relative_location(frame[1])):
                    traceback_location = {'path': path, 'line': int(frame[2])}
            if line.startswith('+++ b/') and not diagnostic:
                diff_path = line[6:].split('\t')[0]
            if diff_path and not diagnostic:
                hunk = re.match(r'^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@', line)
                if hunk:
                    return {'kind': 'diff', 'path': diff_path[:240], 'line': int(hunk[1])}
            test = re.match(r'^not ok \d+\s*-\s*(.+)', line)
            if test:
                if diagnostic.get('test'):
                    break
                diagnostic.update(kind='failure', test=test[1][:240])
            if pending_message and line and line != '...':
                diagnostic.setdefault('message', line[:512])
                pending_message = False
            error = re.match(r'^(?:[A-Za-z]+Error(?: \[[A-Z_]+\])?:|error:)\s*(.+)$', line)
            if error:
                diagnostic.setdefault('kind', 'failure')
                if error[1] in ('|-', '|', '>-'):
                    pending_message = True
                else:
                    diagnostic.setdefault('message', error[1].strip("'\"")[:512])
                if in_traceback and traceback_location:
                    diagnostic.update(traceback_location)
                    break
            field = re.match(r'^(expected|actual|operator):\s*(.+)$', line)
            if field and diagnostic.get('kind') == 'failure':
                diagnostic.setdefault(field[1], field[2][:256])
            location = re.search(r'(file://[^)]+?):(\d+):(\d+)', line)
            if location and diagnostic.get('kind') == 'failure' and 'path' not in diagnostic:
                if path := relative_location(unquote(location[1][7:])):
                    diagnostic.update(path=path, line=int(location[2]), column=int(location[3]))
            if line == '...' and diagnostic.get('test'):
                break
    return diagnostic or None
