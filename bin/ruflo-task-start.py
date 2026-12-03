#!/usr/bin/env python3
"""Check Ruflo readiness and run its task-start hook for an existing swarm."""

import argparse
import json
import os
import re
from pathlib import Path
import subprocess
import sys


def invoke(command, workspace, *arguments):
    return subprocess.run(
        [*command, *arguments], cwd=workspace, timeout=12,
        capture_output=True, text=True, check=True,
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
        if status.get("status") not in ("active", "running") or not status.get("swarmId"):
            return "Ruflo did not report an active swarm"
        daemon = invoke(command, workspace, "daemon", "status")
        if not re.search(r"^\| Status:[^|]*\bRUNNING\b", daemon, re.MULTILINE):
            return "Ruflo daemon is unavailable for this workspace"
        invoke(
            command, workspace, "hooks", "pre-task", "-i", task_id,
            "-d", "Authorized coding workflow task",
        )
    except subprocess.TimeoutExpired:
        return "Ruflo task readiness check timed out"
    except (OSError, subprocess.CalledProcessError, ValueError):
        return "Ruflo task readiness check failed"
    return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workspace", type=Path, default=Path.cwd())
    parser.add_argument("--task-id", required=True)
    parser.add_argument("--node", default="node")
    parser.add_argument("--ruflo-entry", type=Path, default=Path.home() /
                        ".local/share/emdash-context-tools/ruflo-3.82.0/node_modules/ruflo/bin/ruflo.js")
    options = parser.parse_args()
    workspace = options.workspace.resolve(strict=True)
    reason = select_route([options.node, str(options.ruflo_entry.resolve())], workspace, options.task_id)
    if reason:
        publisher = Path(__file__).with_name("workflow-fallback.py")
        result = subprocess.run(
            [sys.executable, str(publisher), "ruflo", "direct_agent_loop", reason,
             "--workspace", str(workspace)],
            check=False,
        )
        if result.returncode:
            return result.returncode
        print("direct_agent_loop")
    else:
        print("ruflo")
    return 0


if __name__ == "__main__":
    sys.exit(main())
