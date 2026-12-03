#!/usr/bin/env python3
"""Produce a reviewable Serena rename patch from a pinned, isolated checkout."""

import argparse
import asyncio
import json
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import sys
import tempfile


SERENA = 'git+https://github.com/oraios/serena@5e4f5cd173c7ff3eed37ee3f1de6c266b937c5dc'


def git(cwd, *args):
    return subprocess.check_output(['git', '-C', cwd, *args], timeout=45)


async def rename(checkout, state, uvx, request):
    env = {**os.environ, 'SERENA_HOME': str(state)}
    args = [uvx, '--offline', '--from', SERENA, 'serena', 'start-mcp-server',
            '--context', 'codex', '--agent-interface', 'tools', '--mode', 'editing',
            '--add-mode', 'no-onboarding', '--project-from-cwd',
            '--enable-web-dashboard', 'false', '--open-web-dashboard', 'false']
    worker = await asyncio.create_subprocess_exec(
        *args, cwd=checkout, env=env, stdin=asyncio.subprocess.PIPE,
        stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.DEVNULL,
    )

    async def send(method, params=None, identifier=None):
        body = {'jsonrpc': '2.0', 'method': method}
        if params is not None:
            body['params'] = params
        if identifier is not None:
            body['id'] = identifier
        worker.stdin.write(json.dumps(body).encode() + b'\n')
        await worker.stdin.drain()
        if identifier is None:
            return None
        while line := await worker.stdout.readline():
            reply = json.loads(line)
            if reply.get('id') == identifier:
                if 'error' in reply or not isinstance(reply.get('result'), dict):
                    raise RuntimeError('Serena rejected the MCP request')
                return reply['result']
        raise RuntimeError('Serena closed the MCP session')

    try:
        await send('initialize', {
            'protocolVersion': '2025-03-26', 'capabilities': {},
            'clientInfo': {'name': 'serena-task-rename', 'version': '1'},
        }, 1)
        await send('notifications/initialized')
        result = await send('tools/call', {'name': 'rename_symbol', 'arguments': request}, 2)
        if result.get('isError') is True:
            raise RuntimeError('Serena could not rename the requested symbol')
    finally:
        worker.stdin.close()
        try:
            await asyncio.wait_for(worker.wait(), 5)
        except TimeoutError:
            worker.kill()
            await worker.wait()


def tracked_file(checkout, name):
    path = PurePosixPath(name)
    file = checkout / path
    if (path.is_absolute() or path.as_posix() != name or '..' in path.parts
            or file.resolve() != file or not file.is_file()
            or not git(checkout, 'ls-files', '--error-unmatch', '--', f':(literal){name}')):
        raise ValueError('Task paths must be exact tracked regular files')


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--workspace', type=Path, required=True)
    cli.add_argument('--base', required=True)
    cli.add_argument('--path', required=True)
    cli.add_argument('--symbol', required=True)
    cli.add_argument('--new-name', required=True)
    cli.add_argument('--owned-path', action='append', required=True)
    cli.add_argument('--uvx', default='uvx')
    args = cli.parse_args()
    root = args.workspace.resolve(strict=True)
    owned = set(args.owned_path)
    if (args.path not in owned or not re.fullmatch(r'[0-9a-f]{40}', args.base)
            or git(root, 'rev-parse', '--verify', 'HEAD').decode().strip() != args.base
            or not re.fullmatch(r'[^\s\x00]{1,200}', args.symbol)
            or not re.fullmatch(r'[^\W\d]\w{0,199}', args.new_name)):
        raise ValueError('Rename requires the current base, an owned source file, and valid symbol names')

    with tempfile.TemporaryDirectory(prefix='serena-rename-') as temp:
        checkout = Path(temp).resolve() / 'checkout'
        git(root, 'clone', '--quiet', '--no-local', '--depth=1', '--no-tags',
            '-c', 'core.hooksPath=/dev/null', '--', str(root), str(checkout))
        if git(checkout, 'rev-parse', 'HEAD').decode().strip() != args.base:
            raise ValueError('Source revision changed during checkout')
        for path in owned:
            tracked_file(checkout, path)
        request = {'relative_path': args.path, 'name_path': args.symbol, 'new_name': args.new_name}
        try:
            asyncio.run(asyncio.wait_for(rename(checkout, Path(temp) / 'state', args.uvx, request), 90))
        except (OSError, RuntimeError, ValueError, TimeoutError):
            publisher = Path(__file__).with_name('workflow-fallback.py')
            subprocess.run([sys.executable, publisher, 'serena', 'codebase_memory_or_rg',
                            'Serena could not complete the task-scoped symbol rename', '--workspace', root],
                           check=True, stdout=sys.stderr, timeout=10)
            return 75
        changed = git(checkout, 'diff', 'HEAD', '--no-renames', '--name-only', '-z').decode().split('\0')[:-1]
        if args.path not in changed or not set(changed) <= owned:
            raise ValueError('Serena rename did not stay within task ownership')
        for path in changed:
            tracked_file(checkout, path)
        git(checkout, 'diff', '--check', 'HEAD')
        patch = git(checkout, 'diff', 'HEAD', '--binary', '--no-ext-diff', '--no-textconv', '--no-color',
                    '--src-prefix=a/', '--dst-prefix=b/')
        if len(patch) > 512 * 1024:
            raise ValueError('Serena rename patch exceeds the output limit')
        if git(root, 'rev-parse', '--verify', 'HEAD').decode().strip() != args.base:
            raise ValueError('Source revision changed during rename')
        sys.stdout.buffer.write(patch)
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        sys.exit(f'serena-task-rename: {error}')
