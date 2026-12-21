#!/usr/bin/env python3
"""Project one admitted graph Codex run into allowlisted telemetry counters."""

import argparse
import errno
import json
import os
import re
import runpy
import stat
import sys
from contextlib import contextmanager
from pathlib import Path

HERE = Path(__file__).resolve().parent
PRIVATE = runpy.run_path(str(HERE / "rtk-opencode-graph-receipt.py"))
METRICS = runpy.run_path(str(HERE / "rtk-metrics.py"))
COUNTS = METRICS["CODEX_COMMAND_FIELDS"]
USAGE = METRICS["CODEX_USAGE_FIELDS"]
HOST_LIMIT = 16 * 1024
BATCH_LIMIT = 64 * 1024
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


@contextmanager
def private_directory(path, parent=None):
    fd = os.open(path, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=parent)
    try:
        info = os.fstat(fd)
        if info.st_uid != os.getuid() or info.st_mode & 0o077:
            raise ValueError("receipt directory is not private")
        yield fd
    finally:
        os.close(fd)


def host_record(parent, name):
    fd = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=parent)
    with os.fdopen(fd, "rb") as stream:
        info = os.fstat(stream.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_nlink != 1 or info.st_mode & 0o077:
            raise ValueError("host evidence is not private")
        raw = stream.read(HOST_LIMIT + 1)
    if len(raw) > HOST_LIMIT:
        raise ValueError("host evidence too large")

    def invalid_number(_):
        raise ValueError("invalid host evidence number")

    value = json.loads(raw.decode("utf-8"), object_pairs_hook=PRIVATE["unique_object"], parse_constant=invalid_number)
    if not isinstance(value, dict):
        raise ValueError("invalid host evidence")
    return value


def project(root, run_id):
    with private_directory(root) as base, private_directory("admissions", base) as admissions:
        return read_admitted(base, admissions, run_id)


def read_admitted(base, admissions, run_id):
    if not isinstance(run_id, str) or not PRIVATE["RUN_ID"].fullmatch(run_id):
        raise ValueError("invalid run ID")
    consumed = os.stat(run_id + ".consumed", dir_fd=admissions, follow_symlinks=False)
    if (
        not stat.S_ISREG(consumed.st_mode)
        or consumed.st_uid != os.getuid()
        or consumed.st_nlink != 1
        or consumed.st_mode & 0o077
        or consumed.st_size != 0
    ):
        raise ValueError("admission marker is not private")
    admission = host_record(admissions, run_id + ".json")
    graph = host_record(admissions, run_id + ".graph-receipt.json")
    terminal = host_record(admissions, run_id + ".terminal.json")
    binding = {key: admission.get(key) for key in BINDING}
    if (
        admission.get("runId") != run_id
        or admission.get("model", "codex") != "codex"
        or any(not isinstance(value, str) or not value.strip() or "\0" in value for value in binding.values())
        or not os.path.isabs(binding["checkout"])
        or graph != binding
    ):
        raise ValueError("receipt does not match the host admission")
    code = terminal.get("exitCode")
    if type(code) is not int or not 0 <= code <= 255 or terminal != {**binding, "runId": run_id, "exitCode": code}:
        raise ValueError("receipt does not match the host terminal record")
    with private_directory("logs", base) as logs, private_directory(run_id, logs) as run:
        with os.scandir(run) as entries:
            return read_attempts(run, run_id, code, entries)


def read_attempts(run, run_id, terminal_code, entries):
    receipts = []
    deliveries = (
        item.name for item in entries if item.name.startswith("langfuse-delivery-") and item.name.endswith(".json")
    )
    for index, delivery in enumerate(deliveries):
        if index >= 32:
            raise ValueError("attempt inventory exceeds size bound")
        compute = delivery.replace("langfuse-delivery-", "compute-", 1)
        stamp = PRIVATE["COMPUTE"].fullmatch(compute)
        # cli.ts concatenates Date.now() and an unpadded random integer.
        # An alternate spelling would map to the same padded start_ns.
        if not stamp or stamp[1].startswith("0") or (len(stamp[2]) > 1 and stamp[2].startswith("0")):
            raise ValueError("invalid attempt identity")
        trace = PRIVATE["read_private"](delivery, run).get("traceId")
        row = PRIVATE["read_private"](compute, run)
        duration = row.get("durationSeconds")
        exit_code = row.get("exitCode")
        if (
            row.get("runId") != run_id
            or row.get("runtime") != "codex"
            or row.get("requestedRuntime") != "codex"
            or not isinstance(trace, str)
            or not re.fullmatch(r"[a-f0-9]{32}", trace)
            or trace[:16] == "0" * 16
            or type(duration) not in (int, float)
            or not 0 < duration <= 86_400
            or type(exit_code) is not int
            or not 0 <= exit_code <= 255
            or exit_code != terminal_code
        ):
            raise ValueError("compute receipt does not match the admitted run")
        counts = PRIVATE["project_counters"](row.get("codexCommandObservations"), COUNTS)
        if counts[COUNTS[0]] == 0 or sum(counts[key] for key in COUNTS[1:]) != counts[COUNTS[0]]:
            raise ValueError("inconsistent command totals")
        usage = row.get("codexProviderUsage")
        receipts.append(
            {
                "run_id": run_id,
                "trace_id": trace,
                "start_ns": stamp[1] + stamp[2].zfill(6),
                "duration_ms": max(1, round(duration * 1000)),
                "exit_code": exit_code,
                "observations": counts,
                "provider_usage": PRIVATE["project_counters"](usage, USAGE) if usage is not None else None,
                **project_native_rtk(row.get("rtkCodexEstimates"), row.get("rtkCodexCollector")),
            }
        )
    if not receipts:
        raise ValueError("no unique finalized receipts")
    PRIVATE["check_traces"](receipts)
    return sorted(receipts, key=lambda row: (row["start_ns"], row["trace_id"]))


def discover(root, since_ns):
    receipts = []
    with private_directory(root) as base, private_directory("admissions", base) as admissions:
        with os.scandir(admissions) as entries:
            terminals = (entry for entry in entries if entry.name.endswith(".terminal.json"))
            for index, terminal in enumerate(terminals):
                if index >= 4096:
                    raise ValueError("terminal inventory exceeds size bound")
                try:
                    if terminal.stat(follow_symlinks=False).st_mtime_ns < since_ns:
                        continue
                    run_id = terminal.name.removesuffix(".terminal.json")
                    receipts.extend(read_admitted(base, admissions, run_id))
                except (ValueError, RecursionError, OverflowError):
                    continue
                except OSError as exc:
                    if exc.errno not in (errno.ENOENT, errno.ELOOP, errno.ENOTDIR, errno.EISDIR):
                        raise
                    continue
                if len(receipts) > 128:
                    raise ValueError("receipt batch exceeds size bound")
    PRIVATE["check_traces"](receipts)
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
        rows = project(args.root, args.run_id) if args.run_id is not None else discover(args.root, args.since_ns)
        payload = (json.dumps(rows, sort_keys=True, separators=(",", ":")) + "\n").encode("ascii")
        if len(payload) > BATCH_LIMIT:
            raise ValueError("serialized batch exceeds collector limit")
        sys.stdout.buffer.write(payload)
    except (OSError, ValueError, RecursionError, OverflowError):
        parser.exit(1, "No valid admitted Codex RTK receipt available\n")


if __name__ == "__main__":
    main()
