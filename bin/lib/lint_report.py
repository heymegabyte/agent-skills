"""Read local lint evidence without rewriting valid child envelopes."""

import json
from pathlib import Path
import sys


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("duplicate key")
        result[key] = value
    return result


def invalid_constant(value):
    raise ValueError(value)


def classify(path, code, label):
    try:
        data = json.loads(path.read_text(encoding="utf-8"),
                          object_pairs_hook=unique_object, parse_constant=invalid_constant)
        meta = data["meta"]
        if not all(isinstance(meta[key], str) and meta[key].strip()
                   for key in ("repo", "generated_at", "git_sha")):
            raise ValueError("missing metadata")
        rows = data["refs" if label == "pricing" else "drift"]
        if not isinstance(rows, list) or not all(isinstance(row, dict) for row in rows):
            raise ValueError("invalid payload")
        summary = data["summary"]
        status = summary["exit"]
        if type(status) is not int:
            raise ValueError("invalid exit")
    except (KeyError, TypeError, ValueError, RecursionError):
        print("fail")
        print(f"{label} failed to produce a valid report (exit {code})", file=sys.stderr)
        return

    state = ("clean" if status == 0 else "drift") if status == code and code in (0, 1) else "fail"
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
