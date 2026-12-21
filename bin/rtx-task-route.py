#!/usr/bin/env python3
"""Select the local RTX route only when its GPU and requested model are ready."""

import argparse
import json
import subprocess
import sys
from pathlib import Path

HOSTS = ("omen.megabyte.space", "legion.megabyte.space")
PROBE = (
    "gpu=$(nvidia-smi --query-gpu=name --format=csv,noheader 2>/dev/null) "
    "&& printf '%s\\n' \"$gpu\" | grep -q RTX || exit 20; "
    "curl -q --noproxy '*' -fsS --max-time 4 --max-filesize 131072 "
    "http://127.0.0.1:11434/v1/models"
)


def unavailability(host, model):
    try:
        result = subprocess.run(
            ["ssh", "-n", "-o", "BatchMode=yes", "-o", "ConnectTimeout=5", host, PROBE],
            timeout=10,
            capture_output=True,
            check=False,
        )
    except subprocess.TimeoutExpired:
        return "RTX readiness check timed out"
    except OSError:
        return "RTX readiness check could not start"
    if result.returncode == 255:
        return "RTX host is unreachable over its configured SSH route"
    if result.returncode == 20:
        return "RTX device did not pass the GPU readiness check"
    if result.returncode == 28:
        return "RTX model catalog request timed out"
    if result.returncode:
        return "RTX model catalog request failed"
    try:

        def unique(pairs):
            result = dict(pairs)
            if len(result) != len(pairs):
                raise ValueError("duplicate catalog key")
            return result

        if len(result.stdout) > 131072:
            raise ValueError("oversized catalog")
        catalog = json.loads(result.stdout, object_pairs_hook=unique)
        if not isinstance(catalog, dict) or "error" in catalog:
            raise ValueError("invalid catalog")
        entries = catalog["data"]
        if not isinstance(entries, list) or any(
            not isinstance(item, dict) or not isinstance(item.get("id"), str) for item in entries
        ):
            raise ValueError("invalid model entries")
    except (KeyError, TypeError, ValueError, RecursionError):
        return "RTX model catalog response was invalid"
    if not any(item["id"] == model for item in entries):
        return "Requested model is unavailable on the RTX endpoint"
    return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", required=True, choices=HOSTS)
    parser.add_argument("--model", required=True)
    parser.add_argument("--fallback", required=True, choices=("cloud_llm", "cloud_or_cpu"))
    parser.add_argument("--workspace", type=Path, default=Path.cwd())
    args = parser.parse_args()
    if not args.model.strip():
        parser.error("model must be nonempty")
    reason = unavailability(args.host, args.model)
    if reason:
        publisher = Path(__file__).with_name("workflow-fallback.py")
        try:
            result = subprocess.run(
                [sys.executable, str(publisher), "rtx", args.fallback, reason, "--workspace", str(args.workspace)],
                check=False,
                timeout=5,
            )
        except (OSError, subprocess.TimeoutExpired):
            print("Fallback publication unavailable", file=sys.stderr)
            return 1
        if result.returncode:
            return result.returncode
        print(args.fallback)
    else:
        print("rtx")
    return 0


if __name__ == "__main__":
    sys.exit(main())
