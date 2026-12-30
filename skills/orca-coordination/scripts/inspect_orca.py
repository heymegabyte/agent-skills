#!/usr/bin/env python3
"""Read-only Orca ADE metadata. Never install, open Orca, consume mail or launch a worker."""

import argparse
import json
import os
from pathlib import Path
import subprocess
import sys


def object_or_empty(value):
    return value if isinstance(value, dict) else {}


def read(cli, *args):
    """Catch failures without printing subprocess output, paths, or identifiers."""
    try:
        result = subprocess.run(
            [str(cli), *args], stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            timeout=8, check=True, shell=False,
        )
        if args[:2] == ("skills", "get"):
            return {"guide": bool(result.stdout.strip())}
        payload = json.loads(result.stdout)
        if object_or_empty(payload).get("ok") is True:
            return object_or_empty(payload.get("result"))
    except (OSError, subprocess.SubprocessError, ValueError, RecursionError):
        pass
    return {}


def inventory(cli, probe=read):
    if not cli:
        return {"state": "no_explicit_cli", "next": "check_for_trusted_cli"}
    path = Path(cli)
    if not path.is_absolute() or not path.is_file() or not os.access(path, os.X_OK):
        return {"state": "invalid_path", "next": "check_trusted_binary"}
    if sys.platform.startswith("linux") and (
        path.name == "orca" or path.resolve() == Path("/usr/bin/orca").resolve()
    ):
        return {"state": "ambiguous_linux_orca", "next": "verify_managed_cli_manually"}

    status = probe(path, "status", "--json")
    runtime = object_or_empty(status.get("runtime"))
    caller = object_or_empty(status.get("caller"))
    if caller.get("live") is False or "refusal" in caller:
        return {"state": "refused", "caller": "refused", "next": "stop_denied_action"}
    if object_or_empty(status.get("app")).get("restarting"):
        return {"state": "restarting", "next": "retry_read_later"}
    if runtime.get("reachable") is False:
        return {"state": "unreachable", "next": "check_original_runtime"}
    if runtime.get("reachable") is not True:
        return {"state": "unconfirmed_runtime", "next": "check_status_before_new_work"}

    workspace = probe(path, "worktree", "current", "--json")
    tree = object_or_empty(workspace.get("worktree"))
    if caller.get("live") is not True:
        return {"state": "caller_unknown", "caller": "unknown", "next": "verify_caller_on_host"}
    if not tree.get("id"):
        missing = "worktree" in workspace and workspace["worktree"] is None
        return {"state": "projectless" if missing else "workspace_unknown",
                "caller": "verified", "next": "select_and_verify_project"}
    agents = probe(path, "agent", "installed", "--json").get("agents")
    servers = probe(path, "mcp", "list", "--json").get("servers")
    guide = probe(path, "skills", "get", "orchestration").get("guide")
    supported = {"claude", "codex", "antigravity", "gemini"}
    installed = None
    if isinstance(agents, list):
        installed = sorted(supported.intersection(
            a["id"] for a in agents if isinstance(a, dict) and isinstance(a.get("id"), str)
        ))
    local_host = tree.get("hostId") == "local"
    return {
        "state": "reachable", "caller": "verified",
        "live_caller_reported": object_or_empty(status.get("caller")).get("live") is True,
        "worktree_detected": bool(tree.get("id")),
        "worktree_local_to_runtime": local_host if tree.get("hostId") else None,
        "requested_agent_ids_detected": installed,
        "host_mcp_count": len(servers) if isinstance(servers, list) else None,
        "orchestration_guide_returned": guide is True,
        "next": "verify_host_ownership_and_read_full_guide",
    }


def decision(report, *, independent=False, reconciled=False, absent=False):
    """Conservative routing advice. No input here authorizes a dispatch."""
    state = report["state"]
    if state == "refused":
        return "stop_denied_action"
    if not reconciled:
        return "reconcile_original_work_first"
    if state == "unreachable" or (state == "no_explicit_cli" and absent):
        return "native_or_serial" if independent else "hold_for_authority"
    if state == "reachable" and report.get("orchestration_guide_returned"):
        return "verify_host_ownership_and_read_full_guide"
    return "hold_and_verify"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cli", help="Absolute path to a previously verified Stably Orca CLI")
    parser.add_argument("--absence-confirmed", action="store_true",
                        help="Trusted host inventory confirms no Orca CLI")
    parser.add_argument("--independent-authority", action="store_true",
                        help="Native or serial work is separately authorized")
    parser.add_argument("--no-pending-dispatch", action="store_true",
                        help="Coordinator checked for unresolved workers, writes and cancellations")
    args = parser.parse_args()
    report = inventory(args.cli)
    report["route"] = decision(report, independent=args.independent_authority,
                               reconciled=args.no_pending_dispatch, absent=args.absence_confirmed)
    print(json.dumps(report, sort_keys=True))
