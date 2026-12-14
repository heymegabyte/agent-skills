"""Compare immutable milestones with current documentation anchors, offline."""

import argparse
import hashlib
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HISTORY = {
    "30-30-saturated": "afc6c6c50a792d28a53c19efbff596589f2eb4828219f8d1912e7176ba8ecb34",
    "30-30-true-saturated": "20ba6262612fc67efea9df99ae104bf510c8952edbd119657354865ab4e2eeb5",
    "arc-2026-06-18-end": "972a351b561f9fe20aca6b25e4058e642ea7ca960f35d396331b967b301d3924",
}
LATEST = "arc-2026-06-18-end"
# The historic IDs are stable even when a file is shared, moved or consolidated.
SUCCESSORS = {
    30: "rules/payments.md",
    "A5": "reference/mcp-error-semantics.md",
    "A6": "reference/portable-audit-discipline.md",
    "A7": "rules/root-cause-validator-findings.md",
}
ANCHORS = {
    1: "Classify every architectural decision",
    2: "Surface dissent before deciding",
    3: "Write the user-outcome description first",
    4: "one owner can build, verify and maintain",
    5: "Burn rate alerting",
    6: "Track repetitive manual work",
    7: "minimum surface that can possibly fail",
    8: "graceful fallbacks in production",
    9: "Every I/O call must justify its existence",
    10: "time from navigation start",
    11: "The backing store catches up asynchronously",
    12: "may be evicted at any time",
    13: "EU jurisdiction",
    14: "Deprecation timeline",
    15: "Assign each signal one owner",
    16: "machine-parseable JSON",
    17: "explicit cost estimate",
    18: "classified at integration time",
    19: "scope tool access",
    20: "rotation owner and review date",
    21: "Lockfile integrity",
    22: "Validate on receipt",
    23: "Define quality criteria BEFORE tuning",
    24: "Calibrate against periodic human labels",
    25: "Docs live in the repo",
    26: "Trigger: when to write an entry",
    27: "Keep shared middleware thin",
    28: "What survives (actual safety gates)",
    29: "Extraction protocol",
    30: "Refund + Dispute Automation",
    "A1": "Every loop MUST terminate",
    "A2": "Token economics",
    "A3": "Construct a minimal reproduction",
    "A4": "When to use mock vs. live",
    "A5": "isError: true",
    "A6": "machine-readable output",
    "A7": "filter live callers",
}


def load_history():
    snapshots = {}
    for label, expected in HISTORY.items():
        path = ROOT / "rules/audit-baselines" / f"{label}-2026-06-18.json"
        raw = path.read_bytes()
        if path.is_symlink() or hashlib.sha256(raw).hexdigest() != expected:
            raise ValueError(f"baseline changed: {path.name}")
        data = json.loads(raw)
        rows = data["principles"]
        totals = Counter(row["status"] for row in rows)
        summary = data["summary"]
        if (data["label"] != label or data["date"] != "2026-06-18"
                or len(rows) != len({row["id"] for row in rows}) or summary["total"] != len(rows)
                or any(summary[key] != totals[key] for key in ("present", "partial", "missing"))):
            raise ValueError(f"invalid milestone: {label}")
        snapshots[label] = data
    return snapshots


def prose(text):
    """Exclude leading metadata, comments, examples and standalone headings."""
    text = re.sub(r"\A---\n.*?\n---(?:\n|$)", "", text, count=1, flags=re.S)
    text = re.sub(r"<!--.*?(?:-->|$)", "", text, flags=re.S)
    fence = None
    for line in text.splitlines():
        if fence:
            if re.fullmatch(r" {0,3}" + fence[0] + "{" + str(len(fence)) + r",}\s*", line):
                fence = None
            continue
        opening = re.match(r" {0,3}(`{3,}|~{3,})", line)
        if opening:
            fence = opening[1]
        elif line.strip() and not line.startswith(("    ", "\t", ">")):
            yield line.strip()


def evidence(path, phrase):
    if path.is_symlink() or path.parent.is_symlink() or not path.is_file():
        return "missing", None
    raw = path.read_bytes()
    body = list(prose(raw.decode("utf-8")))
    digest = hashlib.sha256(raw).hexdigest()
    if not any(line.strip("#- ") for line in body):
        return "missing", digest
    if (any(phrase.casefold() in line.casefold() for line in body)
            and any(len(line.split()) >= 6 for line in body if not line.startswith("#"))):
        return "present", digest
    return "partial", digest


def audit(label):
    snapshots = load_history()
    selected = snapshots[label]
    current = {row["id"]: row for row in snapshots[LATEST]["principles"]}
    if set(current) != set(ANCHORS):
        raise ValueError("incomplete anchor mapping")
    entries = []
    for row in selected["principles"]:
        key = row["id"]
        target = SUCCESSORS.get(key, f"rules/{current[key]['rule_file']}.md")
        status, digest = evidence(ROOT / target, ANCHORS[key])
        previous = row["status"]
        transition = ("STABLE" if status == previous else "LOST" if status == "missing"
                      else "DEGRADED" if previous == "present" else "GAINED")
        entries.append(dict(id=key, name=row["name"], previous=previous, current=status,
                            transition=transition, source=target, sha256=digest, anchor=ANCHORS[key]))
    return dict(milestone=label, historical=selected["summary"], entries=entries,
                transitions=Counter(item["transition"] for item in entries),
                scope="Document anchors only. Review implementation and policy separately.")


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--milestone", choices=HISTORY, default=LATEST)
    parser.add_argument("--gate", action="store_true", help="fail on lost or degraded evidence")
    args = parser.parse_args()
    try:
        report = audit(args.milestone)
    except (OSError, ValueError) as error:
        parser.error(str(error))
    print(json.dumps(report, indent=2))
    return int(args.gate and any(report["transitions"][key] for key in ("LOST", "DEGRADED")))


if __name__ == "__main__":
    sys.exit(main())
