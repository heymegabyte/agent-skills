#!/usr/bin/env python3
"""Retrieve a bounded Context Mode slice from a local file or approved command output."""

import argparse
import json
from pathlib import Path
import subprocess
import sys
import tempfile

from workflow_context import DEFAULT_SERVER, inspect_file


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--workspace', type=Path, required=True)
    parser.add_argument('--query', action='append', required=True, help='Repeat for up to four scoped queries')
    parser.add_argument('--server', type=Path, default=DEFAULT_SERVER)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--file', type=Path)
    mode.add_argument('--run', nargs=argparse.REMAINDER, help='Final option: approved command and arguments')
    args = parser.parse_args()
    queries = list(dict.fromkeys(query.strip() for query in args.query))
    if len(queries) > 4 or any(not query or len(query) > 200 for query in queries) or args.run == []:
        parser.error('Provide one to four bounded queries and a nonempty command when using --run')
    workspace = args.workspace.resolve(strict=True)
    with tempfile.TemporaryDirectory(prefix='workflow-context-') as folder:
        state = Path(folder).resolve()
        status = 0
        if args.file is not None:
            file_path = (workspace / args.file).resolve(strict=True)
            if not file_path.is_relative_to(workspace) or not file_path.is_file():
                parser.error('Artifact must be a regular file inside the workspace')
        else:
            file_path = state / 'command.log'
            with file_path.open('wb') as stream:
                try:
                    result = subprocess.run(args.run, cwd=workspace, stdin=subprocess.DEVNULL, stdout=stream,
                                            stderr=subprocess.STDOUT, timeout=180)
                    status = result.returncode if result.returncode >= 0 else 128 - result.returncode
                except subprocess.TimeoutExpired:
                    stream.write(b'\nCommand exceeded the 180-second limit.\n')
                    status = 124
                except OSError:
                    stream.write(b'Could not start the requested command.\n')
                    status = 127
        print(json.dumps({'status': status, **inspect_file(file_path, workspace, state / 'index', args.server, queries)}))
        return status


if __name__ == '__main__':
    sys.exit(main())
