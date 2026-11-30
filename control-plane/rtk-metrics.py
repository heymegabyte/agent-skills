#!/usr/bin/env python3
"""Export sanitized estimates for one completed run's private RTK history."""

import argparse
import hashlib
import json
import os
import platform
import re
import shutil
import stat
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FIELDS = {
    "total_commands": "tracked_commands",
    "total_input": "estimated_input_tokens",
    "total_output": "estimated_output_tokens",
    "total_saved": "estimated_tokens_saved",
    "total_time_ms": "tracked_time_ms",
    "oversized_excluded": "oversized_excluded",
}


def label(value):
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_./:@-]{0,127}", value):
        raise argparse.ArgumentTypeError("expected a short, non-secret identifier")
    return value


def collect(binary, database):
    info = database.lstat()
    if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
        raise ValueError("history must be a private regular file owned by the current user")
    env = dict(os.environ, RTK_DB_PATH=str(database.absolute()))
    version = subprocess.check_output([binary, "--version"], text=True, timeout=5).strip()
    if not re.fullmatch(r"rtk [0-9]+\.[0-9]+\.[0-9]+", version):
        raise ValueError("unexpected RTK version banner")
    result = subprocess.run(
        [binary, "gain", "--all", "--format", "json"],
        env=env, capture_output=True, check=True, timeout=10,
    )
    report = json.loads(result.stdout)
    summary = report.get("summary") if isinstance(report, dict) else None
    if not isinstance(summary, dict):
        raise ValueError("unsupported RTK gain summary")
    counters = {}
    for source, target in FIELDS.items():
        value = summary.get(source)
        if type(value) is not int or value < 0:
            raise ValueError(f"invalid RTK counter {source}")
        counters[target] = value
    return version.removeprefix("rtk "), counters


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rtk", default="rtk")
    parser.add_argument("--database", required=True, type=Path)
    for field in ("run", "profile", "harness", "model-route", "project"):
        parser.add_argument(f"--{field}", required=True, type=label)
    args = parser.parse_args()
    binary = shutil.which(args.rtk)
    if not binary:
        parser.exit(1, "RTK executable unavailable\n")
    try:
        version, counters = collect(binary, args.database)
    except (OSError, ValueError, subprocess.SubprocessError):
        parser.exit(1, "RTK metrics unavailable for the supplied private history\n")
    print(json.dumps({
        "schema_version": 1,
        "source": "rtk-gain-isolated-history",
        "run": args.run,
        "host": platform.node(),
        "profile": args.profile,
        "harness": args.harness,
        "model_route": args.model_route,
        "project": args.project,
        "policy_sha256": hashlib.sha256(
            (ROOT / "policies/operational-prompt-hydration.md").read_bytes()
        ).hexdigest(),
        "rtk_version": version,
        "rtk_estimates": counters,
        "eligible_shell_commands": None,
        "actual_provider_usage": None,
    }, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
