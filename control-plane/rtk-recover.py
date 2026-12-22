#!/usr/bin/env python3
"""Recover original bytes referenced by a completed-output RTK adapter."""

import argparse
import io
import json
import os
import sys
from pathlib import Path


class RecoveryParser(argparse.ArgumentParser):
    def error(self, message):
        super().error("Select one recovery mode with its required arguments. Check --help for usage.")


def main():
    parser = RecoveryParser(description=__doc__, allow_abbrev=False)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--store", action="append")
    mode.add_argument("--prune-root", action="append")
    mode.add_argument("--stats-store", action="append", help="Report observed retrieval totals from a private store")
    parser.add_argument("--contains", action="append", help="Return only lines containing this literal marker")
    parser.add_argument("reference", nargs="?")
    args = parser.parse_args()
    for key in ("store", "stats_store", "prune_root", "contains"):
        values = getattr(args, key)
        if values is not None:
            if len(values) != 1:
                parser.error("repeated option")
            setattr(args, key, values[0])
    if any(
        value is not None and not value.strip()
        for value in (args.store, args.stats_store, args.prune_root, args.reference)
    ):
        parser.error("store paths and references must not be empty")
    if (args.store is not None) != (args.reference is not None):
        parser.error("a reference is required only for --store")
    if args.contains is not None and (
        not args.store or not args.contains or "\n" in args.contains or "\r" in args.contains
    ):
        parser.error("--contains requires --store and a nonempty single-line marker")
    if sys.flags.isolated:
        sys.path.insert(0, str(Path(__file__).resolve().parent))
    from rtk_artifacts import Artifacts, prune_runs

    try:
        if args.prune_root:
            print(f"Removed {prune_runs(args.prune_root)} expired RTK run stores")
            return
        if args.stats_store:
            print(json.dumps(Artifacts(args.stats_store, create=False).recovery_stats()))
            return
        store = Artifacts(args.store, create=False)
        data = store.recover(args.reference)
    except (OSError, ValueError) as error:
        if error.args == ("RTK artifact expired",):
            parser.exit(1, "RTK artifact expired\n")
        parser.exit(1, "RTK artifact unavailable. Check store access and reference.\n")
    if args.contains is not None:
        marker = os.fsencode(args.contains)
        data = b"".join(line for line in io.BytesIO(data) if marker in line)
    try:
        sys.stdout.buffer.write(data)
        sys.stdout.buffer.flush()
    except OSError:
        # Prevent another failed flush during interpreter shutdown.
        with open(os.devnull, "wb") as sink:
            os.dup2(sink.fileno(), sys.stdout.fileno())
        parser.exit(1, "RTK output could not be delivered\n")
    store.record_recovery(len(data))


if __name__ == "__main__":
    main()
