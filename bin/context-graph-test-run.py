#!/usr/bin/env python3
"""Run direct Node test callers first, escalating through an owned npm script."""

import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from workflow_context import (
    DEFAULT_SERVER,
    EVIDENCE_BYTES,
    capture_command,
    emit_notice,
    first_diagnostic,
    inspect_file,
)


def select_tests(workspace, evidence):
    plan = evidence.get("testPlan", {})
    binding = plan.get("worktree", {})
    head = subprocess.check_output(
        ["git", "-C", str(workspace), "rev-parse", "--verify", "HEAD"],
        env={key: value for key, value in os.environ.items() if not key.upper().startswith("GIT_")},
        text=True,
        stderr=subprocess.PIPE,
        timeout=10,
    ).strip()
    if binding.get("worktreeRoot") != str(workspace) or binding.get("commit") != head:
        return []
    paths = plan.get("directTests")
    if not isinstance(paths, list) or len(paths) > 12:
        return []
    test_name = re.compile(r".+\.(test|spec)\.[cm]?[jt]s")
    selected = []
    for name in paths:
        if not isinstance(name, str) or not test_name.fullmatch(name):
            return []
        path = Path(name)
        if path.is_absolute() or ".." in path.parts:
            return []
        try:
            resolved = (workspace / path).resolve(strict=True)
        except (OSError, RuntimeError, ValueError):
            return []
        if not resolved.is_relative_to(workspace) or not resolved.is_file() or not test_name.fullmatch(resolved.name):
            return []
        selected.append(str(resolved))
    return list(dict.fromkeys(selected))


def run(workspace, argv, log, notices):
    with log.open("wb") as stream:
        try:
            return capture_command(argv, workspace, stream, 180)
        except subprocess.TimeoutExpired:
            message = f"{log.stem.capitalize()} test command exceeded its 180-second timeout."
            stream.write(f"\n{message}\n".encode())
            notices.append(emit_notice("command_timeout", message))
            return 124
        except OSError:
            return 127


def announce(workspace, reason):
    publisher = Path(__file__).with_name("workflow-fallback.py")
    return subprocess.run(
        [
            sys.executable,
            str(publisher),
            "codebase_memory",
            "broader_test_suite",
            reason,
            "--workspace",
            str(workspace),
        ],
        check=False,
    ).returncode


def main():
    from workflow_cli import WorkflowParser, path_value

    parser = WorkflowParser(description=__doc__)
    parser.single("--workspace", type=path_value, required=True)
    parser.single("--broader-script", required=True, help="Existing npm suite owned by the workspace")
    parser.single("--context-mode-server", default=DEFAULT_SERVER, type=path_value)
    parser.single("--log-query", default="fail")
    args = parser.parse_args()
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9:_-]{0,79}", args.broader_script):
        parser.reject("provide a valid npm script name")
    if not args.log_query.strip() or len(args.log_query) > 200:
        parser.reject("provide a nonempty log query of at most 200 characters")
    workspace = parser.workspace(args.workspace)
    try:
        scripts = json.loads((workspace / "package.json").read_bytes()).get("scripts", {})
        script = scripts.get(args.broader_script)
        if not isinstance(script, str) or not script.strip():
            parser.reject("broader npm script is missing or blank")
        raw = sys.stdin.buffer.read(131073)
        if len(raw) > 131072:
            parser.reject("impact evidence exceeds its size limit")
        tests = select_tests(workspace, json.loads(raw))
    except (OSError, TypeError, AttributeError, ValueError, RecursionError, subprocess.SubprocessError):
        parser.reject("Check the workspace package, Git revision and input evidence")

    output = Path(tempfile.mkdtemp(prefix="emdash-graph-tests-"))
    statuses = {}
    notices = []
    if tests:
        statuses["targeted"] = run(
            workspace,
            ["node", "--experimental-strip-types", "--test", *tests],
            output / "targeted.log",
            notices,
        )
    if not tests or statuses["targeted"]:
        reason = (
            "No complete graph-backed test plan was available"
            if not tests
            else f"Graph-selected tests exited {statuses['targeted']}"
        )
        if announce(workspace, reason):
            print(json.dumps({"statuses": statuses, "logs": str(output)}))
            return 1
        statuses["broader"] = run(workspace, ["npm", "run", args.broader_script], output / "broader.log", notices)
    report = {"statuses": statuses, "logs": str(output)}
    if notices:
        report["notices"] = notices
    verbose = {name for name in statuses if (output / f"{name}.log").stat().st_size > EVIDENCE_BYTES}
    for name in statuses:
        log = output / f"{name}.log"
        if statuses[name] and (diagnostic := first_diagnostic(log, workspace)):
            report.setdefault("diagnostics", {})[name] = diagnostic
        if name in verbose:
            with tempfile.TemporaryDirectory(prefix="workflow-log-index-") as state:
                evidence = inspect_file(
                    log.resolve(),
                    workspace,
                    Path(state),
                    args.context_mode_server,
                    args.log_query,
                    budget=EVIDENCE_BYTES // len(verbose),
                )
            report.setdefault("evidence", {})[name] = evidence
    print(json.dumps(report))
    return statuses.get("targeted", 0) or statuses.get("broader", 0)


if __name__ == "__main__":
    from workflow_cli import run_workflow

    sys.exit(run_workflow(main))
