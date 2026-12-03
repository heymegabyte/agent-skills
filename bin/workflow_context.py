"""Index and retrieve a bounded evidence slice through a private Context Mode session."""

import asyncio
import json
import os


async def index_and_search(server, workspace, state, source, content, query):
    worker = await asyncio.create_subprocess_exec(
        'node', str(server), '--agent', 'codex', cwd=workspace,
        env={**os.environ, 'CONTEXT_MODE_DATA_DIR': str(state)},
        stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.DEVNULL,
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
        await request('tools/call', {'name': 'ctx_index', 'arguments': {'source': source, 'content': content}}, 2)
        result = await request('tools/call', {'name': 'ctx_search', 'arguments': {
            'scope': 'session', 'source': source, 'queries': [query],
        }}, 3)
        return '\n'.join(item['text'] for item in result.get('content', []) if isinstance(item.get('text'), str))
    finally:
        worker.stdin.close()
        try:
            await asyncio.wait_for(worker.wait(), 5)
        except asyncio.TimeoutError:
            worker.kill()
            await worker.wait()
