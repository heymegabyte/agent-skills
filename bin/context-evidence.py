#!/usr/bin/env python3
"""Retrieve a bounded Context Mode slice from a local file or approved command output."""

import argparse
import json
from pathlib import Path
import subprocess
import sys
import tempfile

from workflow_context import DEFAULT_SERVER, capture_command, emit_notice, first_diagnostic, inspect_file, summarize_diff


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--workspace', type=Path, required=True)
    parser.add_argument('--query', action='append', default=[], help='Repeat for up to four scoped queries')
    parser.add_argument('--expand-diff', action='store_true', help='Also retrieve query excerpts from unified diffs')
    parser.add_argument('--include-vendor', action='store_true', help='Include dependency notices and frames in log searches')
    parser.add_argument('--server', type=Path, default=DEFAULT_SERVER)
    parser.add_argument('--timeout', type=int, default=180, help='Command timeout in seconds (1–180)')
    parser.add_argument('--index-timeout', type=int, default=30, help='Context Mode deadline in seconds (1–30)')
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--file', type=Path)
    mode.add_argument('--run', nargs=argparse.REMAINDER, help='Final option: approved command and arguments')
    args = parser.parse_args()
    queries = list(dict.fromkeys(query.strip() for query in args.query))
    if len(queries) > 4 or any(not query or len(query) > 200 for query in queries) or args.run == []:
        parser.error('Provide one to four bounded queries and a nonempty command when using --run')
    if not 1 <= args.timeout <= 180 or not 1 <= args.index_timeout <= 30:
        parser.error('Command timeout must be 1–180 seconds and index timeout must be 1–30 seconds')
    if args.expand_diff and not queries:
        parser.error('Diff expansion requires an explicit query')
    workspace = args.workspace.resolve(strict=True)
    if not workspace.is_dir():
        parser.error('Workspace must be a directory')
    with tempfile.TemporaryDirectory(prefix='workflow-context-') as folder:
        state = Path(folder).resolve()
        status = 0
        timeout_notice = None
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
                    message = f'Command exceeded its {args.timeout}-second timeout.'
                    stream.write(f'\n{message}\n'.encode())
                    status = 124
                    timeout_notice = emit_notice('command_timeout', message)
                except OSError:
                    stream.write(b'Could not start the requested command.\n')
                    status = 127
        report = {'status': status}
        if (diagnostic := first_diagnostic(file_path, workspace)):
            report['diagnostic'] = diagnostic
        if (diff := summarize_diff(file_path)) is not None:
            report['diffSummary'] = diff
        if diff is None or args.expand_diff:
            report.update(inspect_file(file_path, workspace, state / 'index', args.server, queries or ['error'],
                                       include_vendor=args.include_vendor, timeout=args.index_timeout))
        else:
            report['route'] = 'diff_summary'
        if timeout_notice:
            report['timedOut'] = True
            report.setdefault('notices', []).insert(0, timeout_notice)
        if diff and diff['filesOmitted']:
            report.setdefault('notices', []).append(emit_notice(
                'output_limit', f'The diff preview omits {diff["filesOmitted"]} file row(s); totals include all files.',
            ))
        print(json.dumps(report))
        return status


if __name__ == '__main__':
    sys.exit(main())
