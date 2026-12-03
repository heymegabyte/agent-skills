#!/usr/bin/env python3
"""Retrieve a bounded Context Mode slice from a local file or approved command output."""

import argparse
import json
from pathlib import Path
import subprocess
import sys
import tempfile

from workflow_context import DEFAULT_SERVER, capture_command, first_diagnostic, inspect_file


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--workspace', type=Path, required=True)
    parser.add_argument('--query', action='append', required=True, help='Repeat for up to four scoped queries')
    parser.add_argument('--server', type=Path, default=DEFAULT_SERVER)
    parser.add_argument('--timeout', type=int, default=180, help='Command timeout in seconds (1–180)')
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--file', type=Path)
    mode.add_argument('--run', nargs=argparse.REMAINDER, help='Final option: approved command and arguments')
    args = parser.parse_args()
    queries = list(dict.fromkeys(query.strip() for query in args.query))
    if len(queries) > 4 or any(not query or len(query) > 200 for query in queries) or args.run == []:
        parser.error('Provide one to four bounded queries and a nonempty command when using --run')
    if not 1 <= args.timeout <= 180:
        parser.error('Command timeout must be from 1 to 180 seconds')
    workspace = args.workspace.resolve(strict=True)
    if not workspace.is_dir():
        parser.error('Workspace must be a directory')
    with tempfile.TemporaryDirectory(prefix='workflow-context-') as folder:
        state = Path(folder).resolve()
        status = 0
        timed_out = False
        if args.file is not None:
            file_path = (workspace / args.file).resolve(strict=True)
            if not file_path.is_relative_to(workspace) or not file_path.is_file():
                parser.error('Artifact must be a regular file inside the workspace')
        else:
            file_path = state / 'command.log'
            with file_path.open('wb') as stream:
                try:
                    status = capture_command(args.run, workspace, stream, args.timeout)
                except subprocess.TimeoutExpired:
                    stream.write(f'\nCommand exceeded its {args.timeout}-second timeout.\n'.encode())
                    status = 124
                    timed_out = True
                except OSError:
                    stream.write(b'Could not start the requested command.\n')
                    status = 127
        report = {'status': status}
        if (diagnostic := first_diagnostic(file_path, workspace)):
            report['diagnostic'] = diagnostic
        report.update(inspect_file(file_path, workspace, state / 'index', args.server, queries))
        if timed_out:
            report['timedOut'] = True
        print(json.dumps(report))
        return status


if __name__ == '__main__':
    sys.exit(main())
