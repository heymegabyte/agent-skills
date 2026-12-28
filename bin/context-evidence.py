#!/usr/bin/env python3
"""Retrieve a bounded Context Mode slice from a local file or approved command output."""

import argparse
import json
import subprocess
import sys
import tempfile
from ipaddress import ip_address
from pathlib import Path
from urllib.parse import urlsplit

from workflow_context import (
    DEFAULT_SERVER,
    capture_command,
    emit_notice,
    first_diagnostic,
    inspect_file,
    inspect_url,
    summarize_diff,
)


def main():
    from workflow_cli import SingleValue, WorkflowParser, path_value

    parser = WorkflowParser(description=__doc__)
    parser.single("--workspace", type=path_value, required=True)
    parser.add_argument("--query", action="append", default=[], help="Repeat for up to four scoped queries")
    parser.add_argument("--expand-diff", action="store_true", help="Also retrieve query excerpts from unified diffs")
    parser.add_argument(
        "--include-vendor", action="store_true", help="Include dependency notices and frames in log searches"
    )
    parser.single("--server", type=path_value, default=DEFAULT_SERVER)
    parser.single("--timeout", type=int, default=180, help="Command timeout in seconds (1-180)")
    parser.single("--index-timeout", type=int, default=30, help="Context Mode deadline in seconds (1-30)")
    parser.single("--captured-file", type=path_value, help="In-workspace copy of the requested URL for fallback")
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--file", type=path_value, action=SingleValue)
    mode.add_argument("--url", action=SingleValue, help="Approved public HTTPS research source")
    mode.add_argument("--run", nargs=argparse.REMAINDER, help="Final option: approved command and arguments")
    args = parser.parse_args()
    queries = list(dict.fromkeys(query.strip() for query in args.query))
    if (
        len(queries) > 4
        or any(not query or len(query) > 200 for query in queries)
        or (args.run is not None and (not args.run or not args.run[0].strip()))
    ):
        parser.reject("Provide one to four bounded queries and a nonempty command when using --run")
    if not 1 <= args.timeout <= 180 or not 1 <= args.index_timeout <= 30:
        parser.reject("Command timeout must be 1-180 seconds and index timeout must be 1-30 seconds")
    if args.expand_diff and not queries:
        parser.reject("Diff expansion requires an explicit query")
    workspace = parser.workspace(args.workspace)

    if args.captured_file is not None and args.url is None:
        parser.reject("A captured web artifact requires an explicit source URL")
    if args.url is not None:
        try:
            parsed = urlsplit(args.url)
            host = parsed.hostname or ""
            if (
                parsed.scheme != "https"
                or not host
                or parsed.username is not None
                or parsed.password is not None
                or parsed.port not in (None, 443)
                or any(char.isspace() or not char.isprintable() for char in args.url)
                or "\\" in args.url
                or "%" in host
                or len(args.url) > 2048
            ):
                raise ValueError("Provide a public HTTPS URL without credentials")
            try:
                address = ip_address(host)
            except ValueError:
                if "." not in host.rstrip(".") or host.rstrip(".").endswith((".localhost", ".local", ".internal")):
                    raise ValueError("Provide a public HTTPS hostname") from None
            else:
                if not address.is_global:
                    raise ValueError("Provide a public HTTPS address")
        except ValueError:
            parser.reject("Provide a public HTTPS URL without credentials")
    with tempfile.TemporaryDirectory(prefix="workflow-context-") as folder:
        state = Path(folder).resolve()
        if args.url is not None:
            captured = parser.artifact(workspace, args.captured_file) if args.captured_file else None
            report = inspect_url(
                args.url, workspace, state / "index", args.server, queries or ["summary"], args.index_timeout, captured
            )
            print(json.dumps(report))
            return report["status"]
        status = 0
        timeout_notice = None
        if args.file is not None:
            file_path = parser.artifact(workspace, args.file)
        else:
            file_path = state / "command.log"
            with file_path.open("wb") as stream:
                try:
                    status = capture_command(args.run, workspace, stream, args.timeout)
                except subprocess.TimeoutExpired:
                    message = f"Command exceeded its {args.timeout}-second timeout."
                    stream.write(f"\n{message}\n".encode())
                    status = 124
                    timeout_notice = emit_notice("command_timeout", message)
                except OSError:
                    stream.write(b"Could not start the requested command.\n")
                    status = 127
        report = {"status": status}
        if diagnostic := first_diagnostic(file_path, workspace):
            report["diagnostic"] = diagnostic
        if (diff := summarize_diff(file_path)) is not None:
            report["diffSummary"] = diff
        if diff is None or args.expand_diff:
            report.update(
                inspect_file(
                    file_path,
                    workspace,
                    state / "index",
                    args.server,
                    queries or ["error"],
                    include_vendor=args.include_vendor,
                    timeout=args.index_timeout,
                )
            )
        else:
            report["route"] = "diff_summary"
        if timeout_notice:
            report["timedOut"] = True
            report.setdefault("notices", []).insert(0, timeout_notice)
        if diff and diff["filesOmitted"]:
            report.setdefault("notices", []).append(
                emit_notice(
                    "output_limit",
                    f"The diff preview omits {diff['filesOmitted']} file row(s); totals include all files.",
                )
            )
        print(json.dumps(report))
        return status


if __name__ == "__main__":
    from workflow_cli import run_workflow

    sys.exit(run_workflow(main))
