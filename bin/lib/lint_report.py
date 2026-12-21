"""Read local lint evidence without rewriting valid child envelopes."""

import json
import sys
from pathlib import Path


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("duplicate key")
        result[key] = value
    return result


def invalid_constant(value):
    raise ValueError(value)


def report_state(label, rows, summary, code):
    status = summary["exit"]
    if type(status) is not int or status != code or code not in (0, 1):
        return "fail"
    skipped = summary.get("skipped", False)
    if type(skipped) is not bool:
        return "fail"
    if skipped:
        return "skip" if label == "semgrep-rules" and not rows and code == 0 else "fail"
    if label == "pricing":
        counts = dict.fromkeys(("current", "stale", "unannotated"), 0)
        for row in rows:
            name = row.get("status")
            if name not in counts:
                return "fail"
            counts[name] += 1
        counts["total"] = len(rows)
        drift = counts["stale"]
    else:
        drift = len(rows)
        counts = {"non_compliant" if label == "skill-required-fields" else "drift_count": drift}
    for key, expected in counts.items():
        if key in summary and (type(summary[key]) is not int or summary[key] != expected):
            return "fail"
    if bool(drift) != bool(status):
        return "fail"
    return "drift" if status else "clean"


def classify(path, code, label):
    try:
        data = json.loads(
            path.read_text(encoding="utf-8"), object_pairs_hook=unique_object, parse_constant=invalid_constant
        )
        meta = data["meta"]
        if not all(isinstance(meta[key], str) and meta[key].strip() for key in ("repo", "generated_at", "git_sha")):
            raise ValueError("missing metadata")
        rows = data["refs" if label == "pricing" else "drift"]
        if not isinstance(rows, list) or not all(isinstance(row, dict) for row in rows):
            raise ValueError("invalid payload")
        summary = data["summary"]
        status = summary["exit"]
        if type(status) is not int:
            raise ValueError("invalid exit")
        state = report_state(label, rows, summary, code)
    except (OSError, KeyError, TypeError, ValueError, RecursionError):
        print("fail")
        print(f"{label} failed to produce a valid report (exit {code})", file=sys.stderr)
        return

    print(state)
    print(f"{label} {state} (process {code}) {json.dumps(summary)}", file=sys.stderr)
    for row in rows:
        if row.get("status") != "current":
            print("  " + json.dumps(row, ensure_ascii=True), file=sys.stderr)
    # Only trust the original bytes after successful parsing. Keep valid
    # evidence even when the status disagrees with the process exit.
    path.with_suffix(".valid").touch()


if __name__ == "__main__":
    source = Path(sys.argv[1])
    if len(sys.argv) == 2:
        with source.open("rb") as stream:
            raw = stream.read(4096)
        print(" ".join(raw.decode("utf-8", "replace").splitlines()[:5])[:200].replace("\0", ""))
    else:
        classify(source, int(sys.argv[2]), sys.argv[3])
