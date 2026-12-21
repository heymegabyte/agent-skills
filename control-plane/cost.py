#!/usr/bin/env python3
"""Per-project cost + activity rollup over the fleet's run.json ledger (estate idea #2).

Reads the fleet's canonical per-run records (``AI/logs/*/run.json`` — the ledger ``fleet.py`` writes)
and aggregates, per project: run count, outcomes (success / failure / no-op), duration, the runtimes
used, and compute usage. When run ON the fleet host it also can report supplementary external $ sources
(``clawo runs``, ``openclaw gateway usage-cost``) if their CLIs are present — fail-soft, so it runs
anywhere (locally: the ledger-derived view; on the host: + live $).

Usage aggregation is SHAPE-AGNOSTIC: it sums whatever numeric fields appear in
``compute[].events[].usage`` (tokens, cost, …), so it tracks token/$ spend without hard-coding any
one provider's usage schema. Pairs with the no-op guard (idea #1): a loop that fails RED on hollow
runs + a rollup that shows what each project actually spent = the fleet cost-accountability loop.
"""

import argparse
import json
import math
import os
import re
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

DEFAULT_LOGS = Path(os.environ.get("AI_HOME", Path.home() / "ai")) / "logs"


def _load(logs_dir):
    records = []
    skipped = 0
    for path in sorted(Path(logs_dir).glob("*/run.json")):
        try:
            if path.parent.is_symlink() or path.is_symlink() or not path.is_file():
                raise ValueError("expected a regular run file")
            record = json.loads(path.read_text(encoding="utf-8"))
            if not isinstance(record, dict):
                raise ValueError("expected a record")
            records.append(record)
        except (OSError, ValueError, RecursionError):
            skipped += 1
    return records, skipped


def load_runs(logs_dir):
    return _load(logs_dir)[0]


def objects(items):
    if isinstance(items, list):
        yield from (item for item in items if isinstance(item, dict))


def label(value):
    return value if isinstance(value, str) and value.strip() else "unknown"


def numeric(value):
    return type(value) is int or (type(value) is float and math.isfinite(value))


def accumulate(totals, key, value):
    try:
        result = totals.get(key, 0) + value
    except OverflowError as error:
        raise ValueError("usage overflow") from error
    if not numeric(result):
        raise ValueError("usage overflow")
    totals[key] = result


def add_usage(totals, entry):
    for event in objects(entry.get("events")):
        usage = event.get("usage")
        if isinstance(usage, dict):
            for key, value in usage.items():
                if numeric(value):
                    accumulate(totals, key, value)


def rounded(totals):
    return {key: round(value, 4) for key, value in totals.items()}


def sum_usage(compute):
    totals = {}
    for entry in objects(compute):
        add_usage(totals, entry)
    return rounded(totals)


def classify(record):
    if record.get("status") == "success":
        return "success"
    if record.get("failureCategory") == "no-op":
        return "noop"
    return record.get("status", "unknown")


def rollup(records):
    projects = defaultdict(
        lambda: {
            "runs": 0,
            "success": 0,
            "failure": 0,
            "noop": 0,
            "durationSeconds": 0,
            "durationSamples": 0,
            "runtimes": defaultdict(int),
            "usage": {},
        }
    )
    for record in records:
        if not isinstance(record, dict):
            continue
        bucket = projects[label(record.get("project"))]
        bucket["runs"] += 1
        outcome = classify(record)
        if outcome == "success":
            bucket["success"] += 1
        elif outcome in ("failure", "noop"):
            bucket["failure"] += 1
            bucket["noop"] += int(outcome == "noop")
        duration = record.get("durationSeconds")
        if outcome in ("success", "failure", "noop") and numeric(duration) and 0 <= duration <= 1e308:
            accumulate(bucket, "durationSeconds", duration)
            bucket["durationSamples"] += 1
        for entry in objects(record.get("compute")):
            bucket["runtimes"][label(entry.get("runtime"))] += 1
            add_usage(bucket["usage"], entry)
    for bucket in projects.values():
        completed = bucket["success"] + bucket["failure"]
        bucket["completed"] = completed
        bucket["successRate"] = round(bucket["success"] / completed, 3) if completed else None
        samples = bucket["durationSamples"]
        bucket["avgDurationSeconds"] = round(bucket["durationSeconds"] / samples, 1) if samples else None
        bucket["durationSeconds"] = round(bucket["durationSeconds"], 1)
        bucket["usage"] = rounded(bucket["usage"])
        bucket["runtimes"] = dict(bucket["runtimes"])
    return dict(sorted(projects.items()))


def cell(text):
    return re.sub(r"[\x00-\x1f\x7f]", " ", str(text)).replace("\\", "\\\\").replace("|", r"\|").replace("<", "&lt;")


def external_cost():
    """Host-only richer $ sources, fail-soft. Returns {source: data} for whatever is reachable."""
    sources = {}
    probes = {
        "clawo": ["clawo", "runs", "--json"],
        "openclaw": ["openclaw", "gateway", "usage-cost", "--all-agents", "--json"],
    }
    for name, cmd in probes.items():
        try:
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=25)
            if result.returncode == 0 and result.stdout.strip():
                data = json.loads(result.stdout)
                json.dumps(data, allow_nan=False)
                if isinstance(data, (dict, list)):
                    sources[name] = data
        except (OSError, ValueError, subprocess.SubprocessError, RecursionError):
            continue
    return sources


def render(report):
    lines = [
        "# Fleet cost + activity",
        "",
        f"{report['meta']['records']} run record(s) · logs: `{cell(report['meta']['logs'])}`",
        "",
    ]
    if report["meta"]["records"] == 0:
        lines.append("_No run records found. Run on the fleet host (AI/logs) for live data._")
    else:
        lines.append("| Project | Runs | OK | FAIL | no-op | OK% | avg dur | usage |")
        lines.append("|---|--:|--:|--:|--:|--:|--:|---|")
        for project, bucket in report["byProject"].items():
            rate = "—" if bucket["successRate"] is None else f"{bucket['successRate'] * 100:.0f}%"
            average = "—" if bucket["avgDurationSeconds"] is None else f"{bucket['avgDurationSeconds']:g}s"
            usage = ", ".join(f"{cell(k)}={v}" for k, v in bucket["usage"].items()) or "—"
            lines.append(
                f"| {cell(project)} | {bucket['runs']} | {bucket['success']} | {bucket['failure']} | "
                f"{bucket['noop']} | {rate} | "
                f"{average} | {usage} |"
            )
    if report["meta"].get("skipped"):
        lines.append(f"Skipped unreadable or malformed records: {report['meta']['skipped']}")
    if report.get("externalSources"):
        lines += ["", f"Supplementary external sources: {', '.join(report['externalSources'])}"]
    return "\n".join(lines)


def build(logs_dir, with_external=False):
    records, skipped = _load(logs_dir)
    report = {
        "meta": {"logs": str(logs_dir), "records": len(records), "skipped": skipped},
        "byProject": rollup(records),
        "externalSources": [],
    }
    if with_external:
        ext = external_cost()
        report["externalSources"] = sorted(ext.keys())
        report["external"] = ext
    return report


def main():
    parser = argparse.ArgumentParser(description="Fleet per-project cost + activity rollup (idea #2).")
    parser.add_argument("--logs", default=str(DEFAULT_LOGS))
    parser.add_argument("--json", action="store_true", help="emit JSON on stdout")
    parser.add_argument("--with-external", action="store_true", help="include separate clawo/openclaw $ (host only)")
    args = parser.parse_args()
    report = build(args.logs, args.with_external)
    if args.json:
        print(json.dumps(report, indent=2, allow_nan=False))
    else:
        print(render(report), file=sys.stderr)
        print(json.dumps(report, allow_nan=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
