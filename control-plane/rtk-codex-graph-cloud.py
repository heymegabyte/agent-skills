#!/usr/bin/env python3
"""Deliver a host-projected Codex graph receipt to US Langfuse Cloud."""

import argparse
import base64
import fcntl
import json
import os
from pathlib import Path
import re
import runpy
import sqlite3
import subprocess
import sys

HERE = Path(__file__).resolve().parent
CLOUD = runpy.run_path(str(HERE / "rtk-opencode-graph-cloud.py"))
READER = runpy.run_path(str(HERE / "rtk-codex-graph-receipt.py"))
MAX_BYTES = 64 * 1024


def validated(row):
    fields = {"run_id": READER["PRIVATE"]["RUN_ID"], "trace_id": r"[a-f0-9]{32}",
              "start_ns": r"[0-9]{19}"}
    out = {}
    for key, pattern in fields.items():
        value = row.get(key)
        if not isinstance(value, str) or not re.fullmatch(pattern, value):
            raise ValueError("invalid receipt identity")
        out[key] = value
    for key, maximum in (("duration_ms", 86_400_000), ("exit_code", 255)):
        value = row.get(key)
        if type(value) is not int or not (1 if key == "duration_ms" else 0) <= value <= maximum:
            raise ValueError("invalid receipt counter")
        out[key] = value
    project = READER["PRIVATE"]["project_counters"]
    keys = READER["COUNTS"]
    counts = project(row.get("observations"), keys)
    if not counts[keys[0]] or sum(counts[key] for key in keys[1:]) != counts[keys[0]]:
        raise ValueError("inconsistent receipt totals")
    out["observations"] = counts
    usage = row.get("provider_usage")
    out["provider_usage"] = project(usage, READER["USAGE"]) if usage is not None else {}
    out.update(READER["project_native_rtk"](row.get("native_estimates"), row.get("collector_provenance")))
    return out


def otlp(row):
    trace = row["trace_id"]
    attributes = {"fleet.runtime": "codex", "fleet.profile": "codex-graph",
                  "fleet.run_id": row["run_id"], "fleet.delivery": "credentialed_host",
                  **{"rtk.codex." + k: v for k, v in row["observations"].items()},
                  **{"rtk.codex_provider_usage." + k: v for k, v in row["provider_usage"].items()},
                  **{"rtk.codex_native_estimates." + k: v for k, v in row.get("native_estimates", {}).items()},
                  **{"rtk.codex_collector." + k: v for k, v in row.get("collector_provenance", {}).items()}}
    span = {
        "traceId": trace, "spanId": trace[:16], "name": "openclaw-fleet:codex:rtk", "kind": 3,
        "startTimeUnixNano": row["start_ns"],
        "endTimeUnixNano": str(int(row["start_ns"]) + row["duration_ms"] * 1_000_000),
        "attributes": [
            {"key": key, "value": {"intValue" if type(value) is int else "stringValue": str(value)}}
            for key, value in attributes.items()
        ],
        "status": {"code": 1 if row["exit_code"] == 0 else 2},
    }
    return json.dumps({"resourceSpans": [{"scopeSpans": [
        {"scope": {"name": "fleet-rtk-receipts"}, "spans": [span]},
    ]}]}).encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check-only", action="store_true")
    args = parser.parse_args()
    os.umask(0o077)
    try:
        data = sys.stdin.buffer.read(MAX_BYTES + 1)
        if len(data) > MAX_BYTES:
            raise ValueError("receipt batch exceeds size bound")
        batch = json.loads(data)
        if not isinstance(batch, list) or len(batch) > 128 or not all(isinstance(r, dict) for r in batch):
            raise ValueError("invalid receipt batch")
        if not batch:
            print(json.dumps({"selected": 0}))
            return
        rows = [validated(row) for row in batch]
        if len({row["trace_id"] for row in rows}) != len(rows):
            raise ValueError("duplicate trace identity")
        keys = [subprocess.check_output(
            ["get-secret", key], stderr=subprocess.DEVNULL, timeout=25,
        ).strip() for key in ("LANGFUSE_PUBLIC_KEY", "LANGFUSE_SECRET_KEY")]
        if not all(keys):
            raise ValueError("Cloud credentials unavailable")
        headers = {"Authorization": "Basic " + base64.b64encode(b":".join(keys)).decode("ascii")}
        deliver = CLOUD["deliver"]
        if args.check_only:
            print(json.dumps(deliver(rows, headers, None, True, encode=otlp)))
            return
        root = Path.home() / ".local/state/emdash-codex-rtk-cloud"
        root.mkdir(parents=True, exist_ok=True, mode=0o700)
        READER["private_directory"](root)
        with os.fdopen(os.open(root / "lock", os.O_CREAT | os.O_NOFOLLOW | os.O_WRONLY, 0o600), "w") as lock:
            fcntl.flock(lock.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
            with sqlite3.connect(root / "attempts.db") as state:
                state.execute("CREATE TABLE IF NOT EXISTS attempts (trace TEXT PRIMARY KEY)")
                print(json.dumps(deliver(rows, headers, state, False, encode=otlp)))
    except (OSError, ValueError, KeyError, TypeError, AttributeError, RecursionError,
            sqlite3.Error, subprocess.SubprocessError):
        parser.exit(1, "Codex RTK Cloud collection failed; check receipt and delivery state\n")


if __name__ == "__main__":
    main()
