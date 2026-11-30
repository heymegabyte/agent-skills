#!/usr/bin/env python3
"""Recover original bytes referenced by a completed-output RTK adapter."""

import argparse
import sys

from rtk_artifacts import Artifacts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--store", required=True)
    parser.add_argument("reference")
    args = parser.parse_args()
    try:
        data = Artifacts(args.store).recover(args.reference)
    except (OSError, ValueError) as error:
        parser.exit(1, f"RTK artifact unavailable: {error}\n")
    sys.stdout.buffer.write(data)


if __name__ == "__main__":
    main()
