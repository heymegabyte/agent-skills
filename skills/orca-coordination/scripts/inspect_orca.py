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
        return {"state": "no_explicit_cli", "next": "resolve_cli_or_use_fallback"}
    path = Path(cli)
    if not path.is_absolute() or not path.is_file() or not os.access(path, os.X_OK):
        return {"state": "invalid_path", "next": "check_trusted_binary"}
    if sys.platform.startswith("linux") and (
        path.name == "orca" or path.resolve() == Path("/usr/bin/orca").resolve()
    ):
        return {"state": "ambiguous_linux_orca", "next": "verify_managed_cli_manually"}

    status = probe(path, "status", "--json")
    runtime = object_or_empty(status.get("runtime"))
    if object_or_empty(status.get("app")).get("restarting"):
        return {"state": "restarting", "next": "retry_read_later"}
    if runtime.get("reachable") is not True:
        return {"state": "unconfirmed_runtime", "next": "check_status_before_new_work"}

    workspace = probe(path, "worktree", "current", "--json")
    tree = object_or_empty(workspace.get("worktree"))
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
        "state": "reachable",
        "live_caller_reported": object_or_empty(status.get("caller")).get("live") is True,
        "worktree_detected": bool(tree.get("id")),
        "worktree_local_to_runtime": local_host if tree.get("hostId") else None,
        "requested_agent_ids_detected": installed,
        "host_mcp_count": len(servers) if isinstance(servers, list) else None,
        "orchestration_guide_returned": guide is True,
        "next": "verify_host_ownership_and_read_full_guide",
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cli", help="Absolute path to a previously verified Stably Orca CLI")
    print(json.dumps(inventory(parser.parse_args().cli), sort_keys=True))
