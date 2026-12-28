#!/usr/bin/env python3
"""Import one hidden value into the protected local fallback store."""

import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
import fleet_enrollment as enrollment


def main():
    if len(sys.argv) != 2 or not re.fullmatch("[A-Z][A-Z0-9_]*", sys.argv[1]):
        raise SystemExit("Usage: fleet-secret-import.py SECRET_NAME")
    name = sys.argv[1]
    with enrollment.destination(local=True) as directory:
        enrollment.require_absent(directory, name)
        value = enrollment.hidden("Secret value (hidden): ")
        enrollment.publish(directory, [(name, value)])
    print("Saved in protected local host state.")


if __name__ == "__main__":
    enrollment.run(main)
