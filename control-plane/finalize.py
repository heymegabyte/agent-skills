#!/usr/bin/env python3
"""Restore a coordinator summary or record interrupted fleet execution."""

import datetime as dt
import math
import os
import re
import tempfile
from pathlib import Path

from fleet import atomic_json, evidence_json, manifest, markdown, now, read_regular, safe_json
from run_context import validate_report

LIMIT = 16 * 1024 * 1024


def timestamp(value):
    parsed = dt.datetime.fromisoformat(value.removesuffix("Z") + "+00:00" if value.endswith("Z") else value)
    if parsed.tzinfo is None:
        raise ValueError("Missing time zone")
    return parsed


def job_id():
    project = os.environ["FLEET_PROJECT"].replace("/", "--")
    return f"{project}-{os.environ['GITHUB_RUN_ID']}-{os.environ['GITHUB_RUN_ATTEMPT']}"


def check_success(record):
    completed = validate_report(record)
    duration = record["durationSeconds"]
    if (
        type(duration) not in (int, float)
        or not math.isfinite(duration)
        or duration < 0
        or timestamp(record["endedAt"]) < timestamp(record["startedAt"])
        or completed.get("completionState") == "in_progress"
        or record["failures"] != []
        or type(record["runtimeExitCode"]) is not int
        or record["runtimeExitCode"] != 0
        or os.environ.get("JOB_RESULT", "success") != "success"
    ):
        raise ValueError("Incomplete result")
    base, result = record["baseCommit"], record["resultCommit"]
    if (
        not re.fullmatch(r"(?:[a-f0-9]{40}|[a-f0-9]{64})", base)
        or not re.fullmatch(r"[a-f0-9]+", result)
        or len(base) != len(result)
    ):
        raise ValueError("Invalid revision")
    if record["publication"] == "verified":
        if base == result or record.get("observedMain") != result:
            raise ValueError("Publication mismatch")
    elif record["publication"] != "unchanged" or base != result or record["files"]:
        raise ValueError("Unverified publication")
    if not isinstance(record["files"], list) or not all(isinstance(f, str) and f for f in record["files"]):
        raise ValueError("Invalid files")
    if not record["files"] and not any(item.strip() for item in completed["majorActions"]):
        raise ValueError("Empty result")
    for test in completed["tests"]:
        status = re.sub(r"[\s-]+", "_", test["status"].strip().casefold())
        if status in {"fail", "failed", "failure", "error", "timed_out", "timeout", "canceled", "cancelled"} or (
            "exit_code" in test and test["exit_code"] != test.get("expected_exit_code", 0)
        ):
            raise ValueError("Failed check")


def restore(path):
    record = evidence_json(path, LIMIT)
    if not isinstance(record, dict) or record.get("status") not in ("success", "failure"):
        raise ValueError("Missing terminal result")
    if "FLEET_PROJECT" in os.environ:
        prefix = job_id()
        if (
            record["project"] != os.environ["FLEET_PROJECT"]
            or type(record.get("schema")) is not int
            or record.get("schema") != 1
            or record.get("sharedWorkflowRevision") != os.environ.get("FLEET_REVISION")
            or not re.fullmatch(re.escape(prefix) + r"(?:-[0-9]+-[a-f0-9]{32})?", record["runId"])
            or (record["status"] == "success" and record["runId"] == prefix)
        ):
            raise ValueError("Foreign record")
    if record["status"] == "success":
        check_success(record)
    return record, markdown(record).encode("utf-8")


def interrupted(output):
    end = now()
    try:
        start = read_regular(output / "started-at", 128).decode().strip()
        duration = (timestamp(end) - timestamp(start)).total_seconds()
        if duration < 0:
            raise ValueError("Future start")
    except (ValueError, OSError, OverflowError):
        start, duration = end, 0
    return safe_json(
        {
            "schema": 1,
            "project": os.environ["FLEET_PROJECT"],
            "runId": job_id(),
            "sharedWorkflowRevision": os.environ.get("FLEET_REVISION"),
            "machine": manifest()["machine"],
            "runner": os.environ.get("RUNNER_NAME", "unknown"),
            "objective": os.environ.get("FLEET_OBJECTIVE") or "Execute one repository-owned /run-the-loop iteration",
            "startedAt": start,
            "endedAt": end,
            "durationSeconds": duration,
            "status": "failure",
            "warnings": [],
            "compute": [],
            "failures": ["No valid terminal record for this execution. Inspect job logs and retained local evidence."],
            "nextActions": ["Check the actual repository and publication state before retrying."],
            "timeline": [{"at": end, "event": "Fallback finalizer recorded incomplete execution"}],
        }
    )


def main():
    output = Path(os.environ["FLEET_OUTPUT"])
    output.mkdir(parents=True, exist_ok=True)
    if output.is_symlink():
        raise ValueError("Expected a local report directory")
    path = output / "run.json"
    try:
        record, summary = restore(path)
    except (OSError, ValueError, TypeError, KeyError, AttributeError, OverflowError, RecursionError):
        record = interrupted(output)
        if path.exists() or path.is_symlink():
            rejected = Path(tempfile.mkdtemp(dir=output, prefix=".rejected-"))
            path.replace(rejected / "run.json")
        atomic_json(path, record)
        summary = markdown(record).encode("utf-8")

    target = output / "summary.md"
    try:
        current = read_regular(target, LIMIT)
    except (OSError, ValueError):
        current = None
    if current != summary:
        with tempfile.TemporaryDirectory(dir=output, prefix=".summary-") as folder:
            staged = Path(folder) / "summary.md"
            staged.touch(mode=0o600)
            staged.write_bytes(summary)
            staged.replace(target)
        if step := os.environ.get("GITHUB_STEP_SUMMARY"):
            with open(step, "ab") as stream:
                stream.write(summary)
    return int(record["status"] == "failure" and "FLEET_PROJECT" in os.environ)


if __name__ == "__main__":
    raise SystemExit(main())
