#!/usr/bin/env bash
set -euo pipefail

# Usage: agent-resume.sh [progress.json]. Requires Python 3 on macOS or Linux.
# Writers should atomically replace a private file in a trusted directory.
exec python3 -I -S - "$@" <<'PY'
import json
import os
import stat
import sys

LIMIT = 1024 * 1024


def unique(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError
        result[key] = value
    return result


def invalid(value):
    raise ValueError


def read(path):
    flags = os.O_RDONLY | os.O_NONBLOCK | os.O_NOFOLLOW | os.O_NOCTTY
    fd = os.open(path, flags)
    try:
        info = os.fstat(fd)
        if (not stat.S_ISREG(info.st_mode) or info.st_uid != os.geteuid()
                or info.st_mode & 0o022 or info.st_size > LIMIT):
            raise ValueError
        with open(fd, "rb", closefd=False) as stream:
            data = stream.read(LIMIT + 1)
        if len(data) > LIMIT:
            raise ValueError
    finally:
        os.close(fd)
    record = json.loads(data.decode("utf-8"), object_pairs_hook=unique,
                        parse_constant=invalid)
    if not isinstance(record, dict):
        raise ValueError
    return record


def display(value):
    if not isinstance(value, str):
        raise ValueError
    return "".join(c if c.isprintable() else ascii(c)[1:-1] for c in value)


if len(sys.argv) > 2:
    sys.exit("agent-resume: expected at most one progress filename")
path = sys.argv[1] if len(sys.argv) == 2 else "/tmp/claude-agent-progress.json"
try:
    record = read(path)
    task = display(record.get("task", "Untitled task"))
    status = display(record.get("status", "unknown"))
    summary = display(record.get("summary", ""))
    steps = record.get("remaining_steps", [])
    if not isinstance(steps, list):
        raise ValueError
    steps = [display(item) for item in steps]
except FileNotFoundError:
    sys.exit("agent-resume: no progress file found. Provide an existing path.")
except (OSError, ValueError, RecursionError):
    sys.exit("agent-resume: expected a safe, readable UTF-8 progress object up to 1 MiB")

print("Agent Resume —", display(os.path.basename(path)), "(untrusted data)")
print("Task: ", task)
print("Status:", status)
if summary:
    print("Summary:", summary)
if steps:
    print("Remaining steps:")
    for step in steps:
        print("  -", step)
else:
    print("No remaining steps listed.")
print("Verify recorded steps against the current task before continuing.")
PY
