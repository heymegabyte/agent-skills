#!/usr/bin/env python3
"""Project captured shell output for a harness that already completed execution."""

import argparse
import sys
from pathlib import Path

from rtk_artifacts import Artifacts
from rtk_output import MAX_BYTES, present


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rtk", required=True)
    parser.add_argument("--store", required=True)
    parser.add_argument("command")
    args = parser.parse_args()
    raw = sys.stdin.buffer.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        return 1

    def retain(data):
        return Artifacts(args.store).retain(data)

    reasons = []
    output, status = present(
        args.command, raw, exit_code=0, truncated=False,
        binary=args.rtk, retain=retain, diagnose=reasons.append,
        recovery_store=Path(args.store).absolute(),
    )
    if reasons:
        return {
            "invalid-utf8": 21, "filter-exit": 22, "filter-stderr": 23,
            "filter-timeout": 24, "filter-spawn": 25, "storage-unavailable": 26,
            "invalid-reference": 27,
        }[reasons[0]]
    if status != "filtered":
        return {"unqualified": 10, "raw": 11, "unchanged": 12, "disabled": 13, "exact": 14}.get(status, 1)
    sys.stdout.buffer.write(output)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
