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
from pathlib import Path

ROOT = Path(__file__).resolve().parent
METRICS = runpy.run_path(str(ROOT / "rtk-metrics.py"))
SCHEMA = runpy.run_path(str(ROOT / "rtk-opencode-graph-receipt.py"))
MAX_BYTES = 32 * 1024 * 1024
TERMINAL = {"succeeded", "failed", "timed_out", "cancelled"}
ROUTE = "litellm/deepseek-v4-pro"
QUERY = """
BEGIN READ ONLY;
SELECT json_build_object('run_id', h.id, 'agent_id', h.agent_id,
    'company_id', h.company_id, 'status', h.status, 'exit_code', h.exit_code,
    'log_ref', h.log_ref, 'log_bytes', h.log_bytes, 'log_sha256', h.log_sha256,
    'model_route', a.adapter_config->>'model',
    'start_ns', ((extract(epoch FROM h.started_at) * 1000000000)::bigint)::text,
    'duration_ms', (extract(epoch FROM h.finished_at - h.started_at) * 1000)::bigint)
FROM heartbeat_runs h JOIN agents a ON a.id = h.agent_id AND a.company_id = h.company_id
WHERE h.id = :'run_id'::uuid AND h.log_store = 'local_file'
    AND h.log_compressed IS FALSE AND a.adapter_type = 'opencode_local';
ROLLBACK;
"""


def load_record(run_id):
    result = subprocess.run(
        ["docker", "exec", "-i", "agent-paperclip-database-1", "psql", "-X", "-qAt",
         "-v", "ON_ERROR_STOP=1", "-v", f"run_id={run_id}", "-U", "paperclip", "-d", "paperclip"],
        input=QUERY, text=True, capture_output=True, check=True, timeout=12,
    )
    return json.loads(result.stdout)


def parse_verified_log(log_root, relative, size, digest):
    path = log_root / relative
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, "rb") as stream:
        info = os.fstat(stream.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o022:
            raise ValueError("log is not an owned regular file")
        if not path.resolve().is_relative_to(log_root.resolve()) or info.st_size != size:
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
    if (row["status"] not in TERMINAL or row["log_ref"] != str(relative)
            or type(size) is not int or not 0 < size <= MAX_BYTES
            or not isinstance(digest, str) or not re.fullmatch(r"[a-f0-9]{64}", digest)):
        raise ValueError("Paperclip run lacks a finalized local log")
    if (row["model_route"] != ROUTE or not re.fullmatch(r"[0-9]{19}", row["start_ns"])
            or type(row["duration_ms"]) is not int or not 0 < row["duration_ms"] <= 86_400_000):
        raise ValueError("invalid registered route or run timing")
    observations, usage = parse_verified_log(log_root, relative, size, digest)
    if not observations["bash_tool_events"]:
        raise ValueError("Paperclip log has no Bash events")
    return {
        "run_id": run_id,
        "trace_id": hashlib.sha256(f"paperclip-opencode-rtk:{run_id}".encode()).hexdigest()[:32],
        "start_ns": row["start_ns"],
        "duration_ms": row["duration_ms"],
        "exit_code": 0 if row["status"] == "succeeded" else 1,
        "configured_model_route": ROUTE,
        "observations": SCHEMA["project_counters"](observations, SCHEMA["COUNTERS"]),
        "provider_usage": SCHEMA["project_counters"](usage, SCHEMA["USAGE"]) if usage else {},
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run-id", required=True)
    args = parser.parse_args()
    if not SCHEMA["RUN_ID"].fullmatch(args.run_id):
        parser.error("invalid Paperclip run ID")
    log_root = Path.home() / ".paperclip/instances/default/data/run-logs"
    try:
        print(json.dumps(project(load_record(args.run_id), log_root)))
    except (OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError):
        parser.exit(1, "Paperclip RTK receipt rejected; check finalized run and retained log\n")


if __name__ == "__main__":
    main()
