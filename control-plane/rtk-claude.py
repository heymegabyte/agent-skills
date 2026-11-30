#!/usr/bin/env python3
"""Project completed Claude Bash stdout through the shared RTK filter."""

import argparse
import fcntl
import json
import os
import re
import stat
import sys
import time
from pathlib import Path

from rtk_artifacts import Artifacts
from rtk_output import MAX_BYTES, command_family, present, receipt_provenance


def record_observation(root, classification, family, raw_bytes, presented_bytes, elapsed_ms):
    """Record counters in the run's existing private recovery directory."""
    try:
        path = Artifacts(root).directory / "observations.jsonl"
        flags = os.O_WRONLY | os.O_APPEND | os.O_CREAT | os.O_NOFOLLOW | os.O_NONBLOCK
        with os.fdopen(os.open(path, flags, 0o600), "ab") as stream:
            fcntl.flock(stream, fcntl.LOCK_EX | fcntl.LOCK_NB)
            info = os.fstat(stream.fileno())
            if (not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid()
                    or info.st_mode & 0o077 or info.st_size >= 65536):
                return
            provenance = receipt_provenance({
                "policy_sha256": os.environ.get("EMDASH_RTK_POLICY_SHA256"),
                "rtk_version": os.environ.get("EMDASH_RTK_VERSION"),
            })
            stream.write((json.dumps({
                **provenance,
                "classification": classification,
                "command_family": family,
                "raw_bytes": raw_bytes,
                "presented_bytes": presented_bytes,
                "presentation_ms": elapsed_ms,
            }) + "\n").encode())
    except OSError:
        pass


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

        start = time.monotonic_ns()
        raw = stdout.encode()
        output, status = present(
            command, raw, exit_code=0, truncated=False,
            binary=binary, retain=retain, recovery_store=directory,
        )
        if status == "filtered":
            if session:
                output += f"Recovery session: {session}\n".encode()
                if len(output) >= len(raw):
                    output, status = raw, "unchanged"
        if args.store_root and os.environ.get("EMDASH_RTK_CLAUDE_RECEIPTS") == "1":
            record_observation(args.store_root, status, command_family(command), len(raw), len(output),
                               (time.monotonic_ns() - start) // 1_000_000)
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
