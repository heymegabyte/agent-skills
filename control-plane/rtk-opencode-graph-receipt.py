#!/usr/bin/env python3
"""Project one retained OpenCode graph run into counters safe for a telemetry collector."""

import argparse
import json
import math
import os
import re
import stat
from pathlib import Path

RUN_ID = re.compile(r"[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}")
COMPUTE = re.compile(r"compute-([0-9]{13})([0-9]{1,6})\.json")
COUNTERS = (
    "bash_tool_events",
    "native_truncated_bash_events",
    "missing_receipts",
    "confirmed_eligible_commands",
    "raw_bytes_observed",
    "presented_bytes_observed",
    "presentation_ms_observed",
)
USAGE = ("observed_steps", "steps_missing_usage", "input", "output", "reasoning", "total", "cache_read", "cache_write")
PAPERCLIP_ROUTES = ("litellm/deepseek-v4-pro", "litellm/deepseek-flash", "deepseek/deepseek-chat")
MAX_BYTES = 1024 * 1024


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("duplicate JSON name")
        result[key] = value
    return result


def check_traces(rows):
    if len({row["trace_id"] for row in rows}) != len(rows):
        raise ValueError("duplicate receipt trace")


def read_private(path, parent=None):
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=parent)
    with os.fdopen(fd, "rb") as stream:
        info = os.fstat(stream.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_nlink != 1 or info.st_mode & 0o077:
            raise ValueError("receipt is not private")
        data = stream.read(MAX_BYTES + 1)
        if len(data) > MAX_BYTES:
            raise ValueError("receipt exceeds size bound")
    value = json.loads(data, object_pairs_hook=unique_object)
    if not isinstance(value, dict):
        raise ValueError("unexpected receipt")
    return value


def project_counters(value, keys):
    if not isinstance(value, dict):
        raise ValueError("unexpected counters")
    projected = {key: value.get(key) for key in keys}
    if any(type(count) is not int or not 0 <= count <= 2**53 - 1 for count in projected.values()):
        raise ValueError("invalid counters")
    return projected


def project_observations(value):
    counts = project_counters(value, COUNTERS)
    events = counts["bash_tool_events"]
    available = events - counts["missing_receipts"]
    # Truncation is independent. Only classified receipts contribute bytes and time.
    if (
        counts["native_truncated_bash_events"] > events
        or counts["confirmed_eligible_commands"] > available
        or counts["presented_bytes_observed"] > counts["raw_bytes_observed"]
        or (available == 0 and (counts["raw_bytes_observed"] or counts["presentation_ms_observed"]))
    ):
        raise ValueError("inconsistent RTK counts")
    return counts


def project(directory, run_id, since_ns=None):
    if not RUN_ID.fullmatch(run_id):
        raise ValueError("invalid run ID")
    run = directory / run_id
    try:
        parent = os.open(run, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    except FileNotFoundError:
        if since_ns is not None:
            return []
        raise
    try:
        return read_run(parent, run_id, since_ns)
    finally:
        os.close(parent)


def read_run(parent, run_id, since_ns):
    results = []
    attempts = (name for name in os.listdir(parent) if name.startswith("langfuse-delivery-") and name.endswith(".json"))
    for index, attempt in enumerate(attempts):
        if index >= 32:
            raise ValueError("unexpected attempt inventory")
        if since_ns is not None and os.stat(attempt, dir_fd=parent, follow_symlinks=False).st_mtime_ns < since_ns:
            continue
        compute = attempt.replace("langfuse-delivery-", "compute-", 1)
        stamp = COMPUTE.fullmatch(compute)
        if not stamp:
            raise ValueError("unexpected attempt inventory")
        delivery = read_private(attempt, parent)
        data = read_private(compute, parent)
        trace = delivery.get("traceId")
        status = data.get("exitCode")
        duration = data.get("durationSeconds")
        provenance = data.get("rtkProvenance")
        if (
            data.get("runId") != run_id
            or data.get("runtime") != "opencode"
            or data.get("modelRoute") != "litellm/deepseek-v4-pro"
            or not isinstance(trace, str)
            or not re.fullmatch(r"[a-f0-9]{32}", trace)
            or trace[:16] == "0" * 16
            or type(status) is not int
            or not 0 <= status <= 255
            or type(duration) not in (int, float)
            or not math.isfinite(duration)
            or not 0 < duration <= 86_400
            or not isinstance(provenance, dict)
        ):
            raise ValueError("invalid run identity or provenance")
        policy = provenance.get("policy_sha256")
        version = provenance.get("rtk_version")
        if (
            not isinstance(policy, str)
            or not re.fullmatch(r"[a-f0-9]{64}", policy)
            or not isinstance(version, str)
            or not re.fullmatch(r"[0-9]{1,4}\.[0-9]{1,4}\.[0-9]{1,4}", version)
        ):
            raise ValueError("invalid RTK provenance")
        counts = project_observations(data.get("rtkObservations"))
        usage = data.get("rtkProviderUsage")
        results.append(
            {
                "run_id": run_id,
                "trace_id": trace,
                "start_ns": stamp[1] + stamp[2].zfill(6),
                "duration_ms": max(1, round(duration * 1000)),
                "exit_code": status,
                "model_route": "litellm/deepseek-v4-pro",
                "policy_sha256": policy,
                "rtk_version": version,
                "observations": counts,
                "provider_usage": project_counters(usage, USAGE) if usage is not None else None,
            }
        )
    if not results and since_ns is None:
        raise ValueError("no finalized receipts")
    check_traces(results)
    return sorted(results, key=lambda receipt: receipt["start_ns"])


def discover(directory, since_ns):
    admissions = directory.parent / "admissions"
    if not admissions.is_dir() or admissions.is_symlink():
        raise ValueError("admission inventory is unavailable")
    results = []
    for index, marker in enumerate(admissions.glob("*.consumed")):
        if index >= 4096:
            raise ValueError("admission inventory exceeds size bound")
        info = marker.lstat()
        if (
            not stat.S_ISREG(info.st_mode)
            or info.st_uid != os.getuid()
            or info.st_nlink != 1
            or info.st_mode & 0o077
            or info.st_size != 0
            or not RUN_ID.fullmatch(marker.stem)
        ):
            raise ValueError("unexpected consumed admission marker")
        results.extend(project(directory, marker.stem, since_ns))
        if len(results) > 128:
            raise ValueError("receipt batch exceeds size bound")
    check_traces(results)
    return sorted(results, key=lambda receipt: (receipt["start_ns"], receipt["trace_id"]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run_id", nargs="?")
    parser.add_argument(
        "--since-ns", type=int, help="Select consumed admissions with delivery receipts modified since this time"
    )
    parser.add_argument("--root", type=Path, default=Path.home() / ".local/share/emdash-opencode-graph/worker-logs")
    args = parser.parse_args()
    if (args.run_id is None) == (args.since_ns is None):
        parser.error("select a run ID or use --since-ns")
    if args.since_ns is not None and args.since_ns < 0:
        parser.error("--since-ns must be nonnegative")
    try:
        rows = discover(args.root, args.since_ns) if args.run_id is None else project(args.root, args.run_id)
        print(json.dumps(rows, sort_keys=True))
    except (OSError, ValueError, RecursionError, OverflowError):
        parser.exit(1, "No valid retained RTK receipt available\n")


if __name__ == "__main__":
    main()
