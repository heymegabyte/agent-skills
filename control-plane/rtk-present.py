#!/usr/bin/env python3
"""Project captured shell output for a harness that already completed execution."""

import argparse
import sys
from pathlib import Path


class PresenterParser(argparse.ArgumentParser):
    def error(self, message):
        # argparse otherwise echoes unexpected values, which can include shell text.
        super().error("Expected one absolute RTK path, one absolute store path and one command")


def main():
    parser = PresenterParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--rtk", action="append", required=True)
    parser.add_argument("--store", action="append", required=True)
    parser.add_argument("command")
    args = parser.parse_args()
    for values in (args.rtk, args.store):
        if len(values) != 1 or not Path(values[0]).is_absolute():
            parser.error("invalid path")
    if not args.command.strip() or len(args.command) > 4096:
        parser.error("invalid command")

    if sys.flags.isolated:
        sys.path.insert(0, str(Path(__file__).resolve().parent))
    from rtk_artifacts import Artifacts
    from rtk_output import MAX_BYTES, present

    store = Path(args.store[0])
    raw = sys.stdin.buffer.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        return 1

    def retain(data):
        return Artifacts(store).retain(data)

    reasons = []
    output, status = present(
        args.command,
        raw,
        exit_code=0,
        truncated=False,
        binary=args.rtk[0],
        retain=retain,
        diagnose=reasons.append,
        recovery_store=store,
    )
    if reasons:
        return {
            "invalid-utf8": 21,
            "filter-exit": 22,
            "filter-stderr": 23,
            "filter-timeout": 24,
            "filter-spawn": 25,
            "storage-unavailable": 26,
            "invalid-reference": 27,
        }[reasons[0]]
    if status != "filtered":
        return {"unqualified": 10, "raw": 11, "unchanged": 12, "disabled": 13, "exact": 14}.get(status, 1)
    sys.stdout.buffer.write(output)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
