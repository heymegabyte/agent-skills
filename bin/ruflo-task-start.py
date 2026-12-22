#!/usr/bin/env python3
"""Check Ruflo readiness and run its task-start hook for an existing swarm."""

import json
import os
import re
import subprocess
import sys
from pathlib import Path


def invoke(command, workspace, *arguments):
    return subprocess.run(
        [*command, *arguments],
        cwd=workspace,
        timeout=12,
        capture_output=True,
        text=True,
        check=True,
        env={**os.environ, "NO_COLOR": "1", "FORCE_COLOR": "0"},
    ).stdout


def select_route(command, workspace, task_id):
    try:
        output = invoke(command, workspace, "mcp", "exec", "-t", "swarm_status", "-p", "{}")
        _, boundary, payload = output.partition("\nResult:\n")
        if not boundary:
            return "Ruflo returned an unreadable swarm status"
        status = json.JSONDecoder().raw_decode(payload.lstrip())[0]
        if not isinstance(status, dict):
            return "Ruflo returned an unreadable swarm status"
        if status.get("status") == "no_swarm" or status.get("totalSwarms") == 0:
            return "Ruflo has no active swarm for this workspace"
        identity = status.get("swarmId")
        if status.get("status") not in ("active", "running") or not isinstance(identity, str) or not identity.strip():
            return "Ruflo did not report an active swarm"
        daemon = invoke(command, workspace, "daemon", "status")
        states = re.findall(r"^[ \t]*[|│][ \t]*Status:[ \t]*([^|│\n]*)[|│]", daemon, re.MULTILINE)
        if len(states) != 1 or not re.fullmatch(
            r"(?:●\s*)?RUNNING(?: \((?:background|foreground)\))?", states[0].strip()
        ):
            return "Ruflo daemon is unavailable for this workspace"
        invoke(
            command,
            workspace,
            "hooks",
            "pre-task",
            "-i",
            task_id,
            "-d",
            "Authorized coding workflow task",
        )
    except subprocess.TimeoutExpired:
        return "Ruflo task readiness check timed out"
    except (OSError, subprocess.CalledProcessError, ValueError):
        return "Ruflo task readiness check failed"
    return None


def main():
    from workflow_cli import WorkflowParser, path_value

    parser = WorkflowParser(description=__doc__)
    parser.single("--workspace", type=path_value, default=Path("."))
    parser.single("--task-id", required=True)
    parser.single("--node", default="node")
    parser.single(
        "--ruflo-entry",
        type=path_value,
        default=Path.home() / ".local/share/emdash-context-tools/ruflo-3.82.0/node_modules/ruflo/bin/ruflo.js",
    )
    options = parser.parse_args()
    workspace = parser.workspace(options.workspace)
    if not options.task_id.strip() or not options.node.strip():
        parser.reject("Provide a nonempty task ID and Node command")
    reason = select_route([options.node, str(options.ruflo_entry.resolve())], workspace, options.task_id)
    if reason:
        publisher = Path(__file__).with_name("workflow-fallback.py")
        result = subprocess.run(
            [sys.executable, str(publisher), "ruflo", "direct_agent_loop", reason, "--workspace", str(workspace)],
            check=False,
        )
        if result.returncode:
            return result.returncode
        print("direct_agent_loop")
    else:
        print("ruflo")
    return 0


if __name__ == "__main__":
    from workflow_cli import run_workflow

    sys.exit(run_workflow(main))
