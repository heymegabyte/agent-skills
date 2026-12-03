#!/usr/bin/env python3
"""Produce a reviewable Serena rename patch from a pinned, isolated checkout."""

import argparse
import asyncio
from collections import Counter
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


def configure_scope(state, languages, ignored_paths):
    if not languages:
        return
    project = state / 'project'
    project.mkdir(parents=True)
    (state / 'serena_config.yml').write_text(json.dumps({
        'projects': [], 'project_serena_folder_location': str(project),
    }))
    (project / 'project.yml').write_text(json.dumps({
        'project_name': 'task-checkout', 'language_servers': languages, 'ignored_paths': ignored_paths,
    }))


async def call_serena(checkout, state, uvx, tool, request, mode='planning'):
    env = {**os.environ, 'SERENA_HOME': str(state)}
    args = [uvx, '--offline', '--from', SERENA, 'serena', 'start-mcp-server',
            '--context', 'codex', '--agent-interface', 'tools', '--mode', mode,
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
        result = await send('tools/call', {'name': tool, 'arguments': request}, 2)
        if result.get('isError') is True:
            raise RuntimeError(f'Serena could not execute {tool}')
        return result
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


def references(checkout, state, uvx, request):
    result = asyncio.run(asyncio.wait_for(call_serena(
        checkout, state, uvx, 'find_referencing_symbols', {**request, 'max_answer_chars': 12000},
    ), 90))
    groups = json.loads(result.get('structuredContent', {}).get('result', 'null'))
    found = Counter()
    if not isinstance(groups, dict):
        raise ValueError('Serena did not return grouped call-site evidence')
    for path, kinds in groups.items():
        if not isinstance(kinds, dict):
            raise ValueError('Serena returned malformed reference groups')
        for kind, rows in kinds.items():
            if not isinstance(rows, list) or not all(isinstance(row, dict)
                    and isinstance(row.get('name_path'), str) for row in rows):
                raise ValueError('Serena returned malformed reference rows')
            found.update((path, kind, row['name_path']) for row in rows)
    return found


def publish_fallback(root, reason):
    publisher = Path(__file__).with_name('workflow-fallback.py')
    subprocess.run([sys.executable, publisher, 'serena', 'codebase_memory_or_rg', reason, '--workspace', root],
                   check=True, stdout=sys.stderr, timeout=10)
    return 75


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--workspace', type=Path, required=True)
    cli.add_argument('--base', required=True)
    cli.add_argument('--path', required=True)
    cli.add_argument('--symbol', required=True)
    operation = cli.add_mutually_exclusive_group(required=True)
    operation.add_argument('--new-name')
    operation.add_argument('--signature-patch', type=Path)
    cli.add_argument('--owned-path', action='append', required=True)
    cli.add_argument('--language-server', action='append', default=[])
    cli.add_argument('--ignore-path', action='append', default=[])
    cli.add_argument('--uvx', default='uvx')
    cli.add_argument('--typecheck', nargs=argparse.REMAINDER)
    args = cli.parse_args()
    if (len(args.language_server) > 8 or len(args.ignore_path) > 64
            or any(not re.fullmatch(r'[a-z][a-z0-9_]{0,39}', name) for name in args.language_server)
            or any(not 1 <= len(path) <= 240 or '\0' in path or '\n' in path for path in args.ignore_path)
            or (args.ignore_path and not args.language_server)):
        cli.error('Index scoping requires explicit language-server IDs and bounded ignore patterns')
    root = args.workspace.resolve(strict=True)
    owned = set(args.owned_path)
    if (args.path not in owned or not re.fullmatch(r'[0-9a-f]{40}', args.base)
            or git(root, 'rev-parse', '--verify', 'HEAD').decode().strip() != args.base
            or not re.fullmatch(r'[^\s\x00]{1,200}', args.symbol)
            or (args.new_name is not None and not re.fullmatch(r'[^\W\d]\w{0,199}', args.new_name))
            or (args.signature_patch is not None) != bool(args.typecheck)):
        raise ValueError('Rename requires the current base, an owned source file, and valid symbol names')

    with tempfile.TemporaryDirectory(prefix='serena-rename-') as temp:
        checkout = Path(temp).resolve() / 'checkout'
        git(root, 'clone', '--quiet', '--no-local', '--depth=1', '--no-tags',
            '-c', 'core.hooksPath=/dev/null', '--', str(root), str(checkout))
        if git(checkout, 'rev-parse', 'HEAD').decode().strip() != args.base:
            raise ValueError('Source revision changed during checkout')
        for path in owned:
            tracked_file(checkout, path)
        request = {'relative_path': args.path, 'name_path': args.symbol}
        state = Path(temp) / 'state'
        configure_scope(state, args.language_server, args.ignore_path)
        try:
            if args.signature_patch:
                before = references(checkout, state, args.uvx, request)
            else:
                asyncio.run(asyncio.wait_for(call_serena(checkout, state, args.uvx, 'rename_symbol',
                    {**request, 'new_name': args.new_name}, mode='editing'), 90))
        except (OSError, RuntimeError, ValueError, TimeoutError):
            return publish_fallback(root, 'Serena could not resolve pre-change call sites' if args.signature_patch else
                                    'Serena could not complete the task-scoped symbol rename')
        if args.signature_patch:
            patch_path = args.signature_patch.resolve(strict=True)
            if not patch_path.is_file() or patch_path.stat().st_size > 512 * 1024:
                raise ValueError('Signature patch must be a regular file within the output limit')
            git(checkout, 'apply', '--index', '--', str(patch_path))
        changed = git(checkout, 'diff', 'HEAD', '--no-renames', '--name-only', '-z').decode().split('\0')[:-1]
        if args.path not in changed or not set(changed) <= owned:
            raise ValueError('Serena rename did not stay within task ownership')
        for path in changed:
            tracked_file(checkout, path)
        git(checkout, 'diff', '--check', 'HEAD')
        if args.signature_patch:
            after_state = Path(temp) / 'after'
            configure_scope(after_state, args.language_server, args.ignore_path)
            try:
                after = references(checkout, after_state, args.uvx, request)
            except (OSError, RuntimeError, ValueError, TimeoutError):
                return publish_fallback(root, 'Serena could not resolve post-change call sites')
            if before - after:
                raise ValueError('Signature patch lost previously indexed references')
            after_files = sorted({path for path, _, _ in after})
            for path in after_files:
                tracked_file(checkout, path)
            subprocess.run(args.typecheck, cwd=checkout, check=True, timeout=90, stdout=sys.stderr)
            if git(root, 'rev-parse', '--verify', 'HEAD').decode().strip() != args.base:
                raise ValueError('Source revision changed during verification')
            print(json.dumps({'base': args.base, 'referenceFilesBefore': sorted({path for path, _, _ in before}),
                              'referenceFilesAfter': after_files, 'referencesBefore': sum(before.values()),
                              'referencesAfter': sum(after.values()), 'typecheck': 'passed'}))
            return 0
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
