#!/usr/bin/env python3
"""Recover original bytes referenced by a completed-output RTK adapter."""

import argparse
import io
import json
import os
import sys

from rtk_artifacts import Artifacts, prune_runs


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--store")
    mode.add_argument("--prune-root")
    mode.add_argument("--stats-store", help="Report observed retrieval totals from a private store")
    parser.add_argument("--contains", help="Return only lines containing this literal marker")
    parser.add_argument("reference", nargs="?")
    args = parser.parse_args()
    if bool(args.store) != bool(args.reference):
        parser.error("a reference is required only for --store")
    if args.contains is not None and (not args.store or not args.contains or "\n" in args.contains):
        parser.error("--contains requires --store and a nonempty single-line marker")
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
        parser.exit(1, f"RTK artifact unavailable: {error}\n")
    if args.contains is not None:
        marker = os.fsencode(args.contains)
        data = b"".join(line for line in io.BytesIO(data) if marker in line)
    sys.stdout.buffer.write(data)
    sys.stdout.buffer.flush()
    store.record_recovery(len(data))


if __name__ == "__main__":
    main()
