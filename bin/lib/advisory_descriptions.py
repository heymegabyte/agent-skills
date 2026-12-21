"""Project only description diagnostics from the shared release parser."""

import json
import sys
from pathlib import Path

from skill_metadata import parse_skill


def inspect(file, text):
    errors = []
    fields, _ = parse_skill(Path(file), text, errors.append)
    value = fields.get("description")
    # The calling audit reports absent and oversized descriptions separately.
    other = [error for error in errors if not error.startswith(f"{file}: expected nonempty description text")]
    return {
        "file": file,
        "description": value if isinstance(value, str) else "",
        "invalid": bool(other) or ("description" in fields and not isinstance(value, str)),
    }


if __name__ == "__main__":
    json.dump([inspect(file, Path(file).read_text(encoding="utf-8")) for file in sys.argv[1:]], sys.stdout)
