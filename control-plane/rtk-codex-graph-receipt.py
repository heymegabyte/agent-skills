#!/usr/bin/env python3
"""Project one admitted graph Codex run into allowlisted telemetry counters."""

import argparse
import json
import math
import os
import re
import runpy
import stat
from pathlib import Path

HERE = Path(__file__).resolve().parent
PRIVATE = runpy.run_path(str(HERE / "rtk-opencode-graph-receipt.py"))
METRICS = runpy.run_path(str(HERE / "rtk-metrics.py"))
COUNTS = METRICS["CODEX_COMMAND_FIELDS"]
USAGE = METRICS["CODEX_USAGE_FIELDS"]
BINDING = ("checkout", "checkpointId", "repoId", "taskId")


def project_native_rtk(estimates, collector):
    projected = {}
    if estimates is not None:
        projected["native_estimates"] = PRIVATE["project_counters"](estimates, METRICS["FIELDS"].values())
    if collector is not None:
        if not isinstance(collector, dict):
            raise ValueError("invalid Codex collector provenance")
        provenance = {}
        for key, pattern in (("policy_sha256", r"[a-f0-9]{64}"), ("rtk_version", r"[0-9]+\.[0-9]+\.[0-9]+")):
            if key in collector:
                value = collector[key]
                if not isinstance(value, str) or len(value) > 64 or not re.fullmatch(pattern, value):
                    raise ValueError("invalid Codex collector provenance")
                provenance[key] = value
        if provenance:
            projected["collector_provenance"] = provenance
    return projected


def private_directory(path):
    info = path.lstat()
    if not stat.S_ISDIR(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
        raise ValueError("receipt directory is not private")


def project(root, run_id):
    if not PRIVATE["RUN_ID"].fullmatch(run_id):
        raise ValueError("invalid run ID")
    admissions = root / "admissions"
    logs = root / "logs"
    run = logs / run_id
    for path in (root, admissions, logs, run):
        private_directory(path)
    consumed = (admissions / (run_id + ".consumed")).lstat()
    if (not stat.S_ISREG(consumed.st_mode) or consumed.st_uid != os.getuid()
            or consumed.st_mode & 0o077 or consumed.st_size != 0):
        raise ValueError("admission marker is not private")
    read_private = PRIVATE["read_private"]
    admission = read_private(admissions / (run_id + ".json"))
    graph = read_private(admissions / (run_id + ".graph-receipt.json"))
    terminal = read_private(admissions / (run_id + ".terminal.json"))
    if (terminal.get("runId") != run_id or type(terminal.get("exitCode")) is not int
            or any(terminal.get(key) != graph.get(key) for key in BINDING)):
        raise ValueError("receipt does not match the host terminal record")
    if (admission.get("runId") != run_id or admission.get("model") != "codex"
            or any(not isinstance(graph.get(key), str) or not graph[key]
                   or graph[key] != admission.get(key) for key in BINDING)):
        raise ValueError("receipt does not match the host admission")

    receipts = []
    for index, delivery in enumerate(run.glob("langfuse-delivery-*.json")):
        if index >= 32:
            raise ValueError("attempt inventory exceeds size bound")
        compute = delivery.with_name(delivery.name.replace("langfuse-delivery-", "compute-", 1))
        stamp = PRIVATE["COMPUTE"].fullmatch(compute.name)
        if not stamp:
            raise ValueError("invalid attempt identity")
        trace = read_private(delivery).get("traceId")
        row = read_private(compute)
        duration = row.get("durationSeconds")
        exit_code = row.get("exitCode")
        if (row.get("runId") != run_id or row.get("runtime") != "codex"
                or row.get("requestedRuntime") != "codex"
                or not isinstance(trace, str) or not re.fullmatch(r"[a-f0-9]{32}", trace)
                or type(duration) not in (int, float) or not math.isfinite(duration)
                or not 0 < duration <= 86_400 or type(exit_code) is not int or not 0 <= exit_code <= 255
                or exit_code != terminal["exitCode"]):
            raise ValueError("compute receipt does not match the admitted run")
        counts = PRIVATE["project_counters"](row.get("codexCommandObservations"), COUNTS)
        if counts[COUNTS[0]] == 0 or sum(counts[key] for key in COUNTS[1:]) != counts[COUNTS[0]]:
            raise ValueError("inconsistent command totals")
        usage = row.get("codexProviderUsage")
        receipts.append({
            "run_id": run_id, "trace_id": trace, "start_ns": stamp[1] + stamp[2].zfill(6),
            "duration_ms": max(1, round(duration * 1000)), "exit_code": exit_code,
            "observations": counts,
            "provider_usage": PRIVATE["project_counters"](usage, USAGE) if usage is not None else None,
            **project_native_rtk(row.get("rtkCodexEstimates"), row.get("rtkCodexCollector")),
        })
    if not receipts or len({row["trace_id"] for row in receipts}) != len(receipts):
        raise ValueError("no unique finalized receipts")
    return sorted(receipts, key=lambda row: row["start_ns"])


def discover(root, since_ns):
    private_directory(root)
    admissions = root / "admissions"
    private_directory(admissions)
    receipts = []
    for index, terminal in enumerate(admissions.glob("*.terminal.json")):
        if index >= 4096:
            raise ValueError("terminal inventory exceeds size bound")
        if terminal.lstat().st_mtime_ns < since_ns:
            continue
        run_id = terminal.name.removesuffix(".terminal.json")
        try:
            receipts.extend(project(root, run_id))
        except (FileNotFoundError, ValueError):
            continue
        if len(receipts) > 128:
            raise ValueError("receipt batch exceeds size bound")
    return sorted(receipts, key=lambda row: (row["start_ns"], row["trace_id"]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run_id", nargs="?")
    parser.add_argument("--since-ns", type=int)
    parser.add_argument("--root", type=Path, default=Path.home() / ".local/share/emdash-graph-fleet")
    args = parser.parse_args()
    if (args.run_id is None) == (args.since_ns is None) or (args.since_ns is not None and args.since_ns < 0):
        parser.error("select a run ID or a nonnegative --since-ns")
    try:
        rows = project(args.root, args.run_id) if args.run_id else discover(args.root, args.since_ns)
        print(json.dumps(rows, sort_keys=True))
    except (OSError, ValueError, RecursionError, OverflowError):
        parser.exit(1, "No valid admitted Codex RTK receipt available\n")


if __name__ == "__main__":
    main()
