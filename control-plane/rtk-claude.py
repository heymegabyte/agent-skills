#!/usr/bin/env python3
"""Project completed Claude Bash stdout through the shared RTK filter."""

import json
import os
import sys
from pathlib import Path

from rtk_artifacts import Artifacts
from rtk_output import MAX_BYTES, present


def main():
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
        binary = os.environ.get("EMDASH_RTK_BIN", "")
        directory = os.environ.get("EMDASH_RTK_STORE", "")
        if not Path(binary).is_absolute() or not Path(directory).is_absolute():
            return

        def retain(data):
            return Artifacts(directory).retain(data)

        output, status = present(
            command, stdout.encode(), exit_code=0, truncated=False,
            binary=binary, retain=retain,
        )
        if status == "filtered":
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
