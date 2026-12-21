#!/usr/bin/env python3
"""Project a digest-verified Paperclip OpenCode heartbeat into Cloud-safe counters."""

import argparse
import hashlib
import json
import os
import re
import runpy
import stat
import subprocess
import tempfile
from contextlib import ExitStack
from pathlib import Path

ROOT = Path(__file__).resolve().parent
METRICS = runpy.run_path(str(ROOT / "rtk-metrics.py"))
SCHEMA = runpy.run_path(str(ROOT / "rtk-opencode-graph-receipt.py"))
MAX_BYTES = 32 * 1024 * 1024
TERMINAL = {"succeeded", "failed", "timed_out", "cancelled"}
ROUTES = SCHEMA["PAPERCLIP_ROUTES"]
QUERY = """
BEGIN READ ONLY;
SELECT json_build_object('run_id', h.id, 'agent_id', h.agent_id,
    'company_id', h.company_id, 'status', h.status,
    'log_ref', h.log_ref, 'log_bytes', h.log_bytes, 'log_sha256', h.log_sha256,
    'model_route', a.adapter_config->>'model',
    'start_ns', ((extract(epoch FROM h.started_at) * 1000000000)::bigint)::text,
    'duration_ms', (extract(epoch FROM h.finished_at - h.started_at) * 1000)::bigint)
FROM heartbeat_runs h JOIN agents a ON a.id = h.agent_id AND a.company_id = h.company_id
WHERE h.log_store = 'local_file'
    AND h.log_compressed IS FALSE AND a.adapter_type = 'opencode_local'
    AND a.adapter_config->>'model' = ANY(string_to_array(:'routes', ','))
    AND h.finished_at IS NOT NULL AND h.log_sha256 IS NOT NULL
    AND h.log_bytes BETWEEN 1 AND 33554432

"""


def load_records(run_id=None, lookback_hours=None):
    if run_id is not None:
        condition = "AND h.id = :'run_id'::uuid"
        binding = f"run_id={run_id}"
    else:
        condition = "AND h.finished_at >= now() - (:'hours'::int * interval '1 hour')"
        binding = f"hours={lookback_hours}"
    result = subprocess.run(
        [
            "docker",
            "exec",
            "-i",
            "agent-paperclip-database-1",
            "psql",
            "-X",
            "-qAt",
            "-v",
            "ON_ERROR_STOP=1",
            "-v",
            binding,
            "-v",
            "routes=" + ",".join(ROUTES),
            "-U",
            "paperclip",
            "-d",
            "paperclip",
        ],
        input=QUERY + condition + " ORDER BY h.finished_at DESC, h.id LIMIT 129;\nROLLBACK;\n",
        text=True,
        capture_output=True,
        check=True,
        timeout=12,
    )
    records = [json.loads(line, object_pairs_hook=SCHEMA["unique_object"]) for line in result.stdout.splitlines()]
    if len(records) > 128:
        raise ValueError("Paperclip receipt window exceeds batch size")
    return records


def parse_verified_log(log_root, relative, size, digest):
    if relative.is_absolute() or ".." in relative.parts:
        raise ValueError("invalid log path")
    flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
    with ExitStack() as stack:
        parent = None
        for component in (log_root, *relative.parts[:-1]):
            parent = os.open(component, flags | os.O_DIRECTORY, dir_fd=parent)
            stack.callback(os.close, parent)
        fd = os.open(relative.name, flags, dir_fd=parent)
    with os.fdopen(fd, "rb") as stream:
        info = os.fstat(stream.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o022:
            raise ValueError("log is not an owned regular file")
        if info.st_size != size:
            raise ValueError("log path or size differs from terminal record")
        data = stream.read(size + 1)
    if len(data) != size or hashlib.sha256(data).hexdigest() != digest:
        raise ValueError("log digest differs from terminal record")
    with tempfile.TemporaryDirectory(prefix="emdash-paperclip-rtk-") as directory:
        snapshot = Path(directory) / "verified.ndjson"
        snapshot.touch(mode=0o600)
        snapshot.write_bytes(data)
        return METRICS["collect_events"](METRICS["read_paperclip_opencode_log"](snapshot))


def project(row, log_root):
    run_id, company, agent = (row[name] for name in ("run_id", "company_id", "agent_id"))
    if any(not SCHEMA["RUN_ID"].fullmatch(value) for value in (run_id, company, agent)):
        raise ValueError("invalid Paperclip identity")
    relative = Path(company) / agent / f"{run_id}.ndjson"
    size, digest = row["log_bytes"], row["log_sha256"]
    if (
        row["status"] not in TERMINAL
        or row["log_ref"] != str(relative)
        or type(size) is not int
        or not 0 < size <= MAX_BYTES
        or not isinstance(digest, str)
        or not re.fullmatch(r"[a-f0-9]{64}", digest)
    ):
        raise ValueError("Paperclip run lacks a finalized local log")
    if (
        row["model_route"] not in ROUTES
        or not re.fullmatch(r"[0-9]{19}", row["start_ns"])
        or type(row["duration_ms"]) is not int
        or not 0 < row["duration_ms"] <= 86_400_000
    ):
        raise ValueError("invalid registered route or run timing")
    observations, usage = parse_verified_log(log_root, relative, size, digest)
    if not observations["bash_tool_events"] and usage is None:
        raise ValueError("Paperclip log has no Bash events or provider usage")
    return {
        "run_id": run_id,
        "trace_id": hashlib.sha256(f"paperclip-opencode-rtk:{run_id}".encode()).hexdigest()[:32],
        "start_ns": row["start_ns"],
        "duration_ms": row["duration_ms"],
        "exit_code": 0 if row["status"] == "succeeded" else 1,
        "configured_model_route": row["model_route"],
        "observations": SCHEMA["project_counters"](observations, SCHEMA["COUNTERS"]),
        "provider_usage": SCHEMA["project_counters"](usage, SCHEMA["USAGE"]) if usage is not None else None,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    selection = parser.add_mutually_exclusive_group(required=True)
    selection.add_argument("--run-id")
    selection.add_argument("--lookback-hours", type=int)
    args = parser.parse_args()
    if args.run_id is not None and not SCHEMA["RUN_ID"].fullmatch(args.run_id):
        parser.error("invalid Paperclip run ID")
    if args.lookback_hours is not None and not 1 <= args.lookback_hours <= 168:
        parser.error("--lookback-hours must be between 1 and 168")
    log_root = Path.home() / ".paperclip/instances/default/data/run-logs"
    try:
        records = load_records(args.run_id, args.lookback_hours)
        if args.run_id is not None:
            if len(records) != 1 or records[0]["run_id"] != args.run_id:
                raise ValueError("Paperclip run lacks a finalized record")
            print(json.dumps(project(records[0], log_root)))
            return
        receipts = []
        seen = set()
        skipped = 0
        for record in records:
            try:
                receipt = project(record, log_root)
                if receipt["run_id"] in seen:
                    raise ValueError("duplicate run")
                seen.add(receipt["run_id"])
                receipts.append(receipt)
            except (OSError, ValueError, KeyError, TypeError, RecursionError, OverflowError):
                skipped += 1
        print(json.dumps({"receipts": receipts, "skipped": skipped}))

    except (OSError, ValueError, KeyError, TypeError, RecursionError, OverflowError, subprocess.SubprocessError):
        parser.exit(1, "Paperclip RTK receipt rejected; check finalized run and retained log\n")


if __name__ == "__main__":
    main()
