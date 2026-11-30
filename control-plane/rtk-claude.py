#!/usr/bin/env python3
"""Project completed Claude Bash stdout through the shared RTK filter."""

import argparse
import json
import os
import re
import sys
from pathlib import Path

from rtk_artifacts import Artifacts
from rtk_output import MAX_BYTES, present


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--store-root", type=Path)
    parser.add_argument("--rtk", type=Path)
    args = parser.parse_args()
    if os.environ.get("RTK_DISABLED") == "1":
        return
    if args.store_root and os.environ.get("EMDASH_RTK_STORE"):
        return  # Process-scoped launcher owns this hook.
    try:
        payload = sys.stdin.buffer.read(2 * MAX_BYTES + 1)
        if len(payload) > 2 * MAX_BYTES:
            return
        event = json.loads(payload)
        if event.get("hook_event_name") != "PostToolUse" or event.get("tool_name") != "Bash":
            return
        result = event.get("tool_response")
        command = event.get("tool_input", {}).get("command")
        if not isinstance(result, dict) or not isinstance(command, str):
            return
        stdout = result.get("stdout")
        if (
            not isinstance(stdout, str) or result.get("stderr") != ""
            or result.get("interrupted") is not False or result.get("isImage") is not False
            or result.get("noOutputExpected", False) is not False
            or any(key not in {"stdout", "stderr", "interrupted", "isImage", "noOutputExpected"}
                   for key in result)
        ):
            return
        binary = args.rtk or Path(os.environ.get("EMDASH_RTK_BIN", ""))
        directory = Path(os.environ.get("EMDASH_RTK_STORE", ""))
        session = None
        if args.store_root:
            session = event.get("session_id")
            if (not args.store_root.is_absolute() or not isinstance(session, str)
                or not re.fullmatch(r"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}", session)):
                return
            directory = Artifacts(args.store_root).directory / session
        if not binary.is_absolute() or not directory.is_absolute():
            return

        def retain(data):
            return Artifacts(directory).retain(data)

        output, status = present(
            command, stdout.encode(), exit_code=0, truncated=False,
            binary=binary, retain=retain,
        )
        if status == "filtered":
            if session:
                output += f"Recovery session: {session}\n".encode()
                if len(output) >= len(stdout.encode()):
                    return
            print(json.dumps({
                "hookSpecificOutput": {
                    "hookEventName": "PostToolUse",
                    "updatedToolOutput": {**result, "stdout": output.decode()},
                },
            }))
    except (OSError, ValueError, AttributeError, UnicodeError):
        return


if __name__ == "__main__":
    main()
