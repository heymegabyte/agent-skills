"""Read sanitized per-run counters from Claude's private RTK observations."""

import fcntl
import json
import os
import sys
from collections import Counter
from pathlib import Path

from rtk_artifacts import SAFE, Artifacts, stable_read
from rtk_output import COMMAND_FAMILIES, receipt_provenance, run_binding

CLASSES = ("filtered", "unchanged", "exact", "unqualified", "raw", "disabled", "degraded", "native_persisted")


FIELDS = ("raw_bytes", "presented_bytes", "presentation_ms")


def unique_fields(pairs):
    fields = dict(pairs)
    if len(fields) != len(pairs):
        raise ValueError("Duplicate observation field")
    return fields


def invalid_constant(_):
    raise ValueError("Non-finite observation value")


def valid_payload(row):
    classification = row.get("classification")
    if "event" in row or classification not in CLASSES or type(row.get("persisted", False)) is not bool:
        return False
    values = [row.get(key) for key in FIELDS]
    if any(type(value) is not int or not 0 <= value <= 2**31 - 1 for value in values):
        return False
    raw, shown, elapsed = values
    if classification == "native_persisted":
        return row.get("persisted") is True and raw == shown == elapsed == 0
    if classification == "filtered":
        return 0 < shown < raw
    return shown == raw and not row.get("persisted", False)


def collect_claude_observations(logdir):
    try:
        store = Artifacts(logdir / "rtk-claude-recovery", create=False)
        with store.opened() as parent:
            fd = os.open("observations.jsonl", os.O_RDONLY | SAFE, dir_fd=parent)
            with os.fdopen(fd, "rb") as source:
                fcntl.flock(fd, fcntl.LOCK_SH | fcntl.LOCK_NB)
                data = stable_read(source, 65536)
    except OSError:
        return None

    counts = Counter()
    totals = Counter()
    provenance = None
    observed_binding = None
    persisted_filtered = failures = interruptions = unknown_interrupts = 0
    uncovered_counts = Counter()
    uncovered_bytes = Counter()
    for line in data.split(b"\n"):
        try:
            row = json.loads(line.decode("utf-8"), object_pairs_hook=unique_fields, parse_constant=invalid_constant)
        except (ValueError, RecursionError):
            continue
        if not isinstance(row, dict):
            continue
        failure = row.get("event") == "native_bash_failure"
        if failure:
            if any(field in row for field in (*FIELDS, "classification", "persisted")):
                continue
            interrupted = row.get("interrupted")
            failures += 1
            interruptions += interrupted is True
            unknown_interrupts += type(interrupted) is not bool
        elif not valid_payload(row):
            continue
        binding = run_binding(row.get("launcher_run_id"), row.get("launcher_run_source"))
        observed_binding = binding if observed_binding is None or observed_binding == binding else {}
        observed_provenance = receipt_provenance(row)
        provenance = (
            observed_provenance
            if provenance is None
            else {key: value for key, value in provenance.items() if observed_provenance.get(key) == value}
        )
        if failure:
            continue
        counts[row["classification"]] += 1
        if row["classification"] != "native_persisted":
            totals.update({key: row[key] for key in FIELDS})
        if row["classification"] == "filtered" and row.get("persisted") is True:
            persisted_filtered += 1
        family = row.get("command_family")
        if row["classification"] == "unqualified" and family in COMMAND_FAMILIES:
            uncovered_counts[family] += 1
            uncovered_bytes[family] += row["raw_bytes"]
    if not counts and not failures:
        return None
    ranked_families = [
        {"family": family, "commands": uncovered_counts[family], "raw_bytes": size}
        for family, size in sorted(uncovered_bytes.items(), key=lambda item: (-item[1], item[0]))
    ]
    return {
        "harness": "claude",
        **({"provenance": provenance} if provenance else {}),
        **({"runBinding": observed_binding} if observed_binding else {}),
        "adapterObservations": {
            "observed_completed_bash_payloads": sum(counts.values()),
            **(
                {
                    "bash_tool_events": sum(counts.values()) + failures,
                    "observed_native_bash_failures": failures,
                    "observed_native_bash_interruptions": interruptions,
                    "native_bash_failures_missing_exit_status": failures,
                    "native_bash_failures_missing_interrupt_status": unknown_interrupts,
                }
                if failures
                else {}
            ),
            "confirmed_eligible_commands": counts["filtered"] + counts["unchanged"],
            "classifications": dict(counts),
            **({"native_persisted_payloads": counts["native_persisted"]} if counts["native_persisted"] else {}),
            **({"persisted_filtered_payloads": persisted_filtered} if persisted_filtered else {}),
            **({"unqualified_by_raw_bytes": ranked_families} if ranked_families else {}),
            **{key + "_observed": totals[key] for key in FIELDS if key in totals},
        },
        "actualProviderUsage": None,
    }


if __name__ == "__main__":
    receipt = collect_claude_observations(Path(sys.argv[1]))
    if receipt and sys.argv[2:] != ["--receipt"]:
        receipt = receipt["adapterObservations"]
    print(json.dumps(receipt or {}))
