#!/usr/bin/env python3
"""Recover original bytes referenced by a completed-output RTK adapter."""

import argparse
import sys

from rtk_artifacts import Artifacts, prune_runs


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--store")
    mode.add_argument("--prune-root")
    parser.add_argument("reference", nargs="?")
    args = parser.parse_args()
    if args.prune_root and args.reference or args.store and not args.reference:
        parser.error("use --store with a reference, or --prune-root by itself")
    try:
        if args.prune_root:
            print(f"Removed {prune_runs(args.prune_root)} expired RTK run stores")
            return
        data = Artifacts(args.store, create=False).recover(args.reference)
    except (OSError, ValueError) as error:
        parser.exit(1, f"RTK artifact unavailable: {error}\n")
    sys.stdout.buffer.write(data)


if __name__ == "__main__":
    main()
