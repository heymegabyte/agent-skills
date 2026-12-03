#!/usr/bin/env python3
"""Publish the same fallback event to the caller and its private journal."""

import argparse
from datetime import datetime, timezone
import fcntl
import json
import os
from pathlib import Path
import stat
import sys


ROUTES = {
    "ruflo": ("direct_agent_loop",),
    "serena": ("codebase_memory_or_rg",),
    "codebase_memory": ("serena_or_grep", "broader_test_suite"),
    "context_mode": ("bounded_read",),
    "cognee": ("xerj_or_local_docs",),
    "xerj": ("rg_or_cognee",),
    "rtx": ("cloud_llm", "cloud_or_cpu"),
}


def append_event(workspace, payload):
    directory = workspace / ".ruflo"
    directory.mkdir(mode=0o700, exist_ok=True)
    directory_fd = os.open(directory, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        directory_info = os.fstat(directory_fd)
        if directory_info.st_uid != os.getuid() or directory_info.st_mode & 0o022:
            raise ValueError("fallback directory must be owned by the caller and protected from other writers")
        descriptor = os.open(
            "fallbacks.jsonl",
            os.O_CREAT | os.O_APPEND | os.O_WRONLY | os.O_NOFOLLOW | os.O_NONBLOCK,
            0o600,
            dir_fd=directory_fd,
        )
        with os.fdopen(descriptor, "ab") as journal:
            info = os.fstat(journal.fileno())
            if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
                raise ValueError("fallback journal must be a private regular file")
            fcntl.flock(journal, fcntl.LOCK_EX)
            journal.write(payload)
            journal.flush()
            os.fsync(journal.fileno())
    finally:
        os.close(directory_fd)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("service", choices=ROUTES)
    parser.add_argument("next_tier")
    parser.add_argument("reason", help="Short user-visible reason with no secrets")
    parser.add_argument("--workspace", type=Path, default=Path.cwd())
    parser.add_argument("--file")
    parser.add_argument("--language")
    args = parser.parse_args()
    if args.next_tier not in ROUTES[args.service]:
        parser.error("fallback tier does not belong to the specified service")
    reason = args.reason.strip()
    if not reason or len(reason) > 240 or any(not char.isprintable() for char in reason):
        parser.error("reason must be a single printable line of 1 to 240 characters")
    banner = f"[FALLBACK: {args.service} -> {args.next_tier} | {reason}]"
    event = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "service": args.service,
        "next_tier": args.next_tier,
        "reason": reason,
        "banner": banner,
    }
    if args.file is not None:
        event["file"] = args.file
    if args.language is not None:
        event["language"] = args.language
    try:
        append_event(args.workspace.resolve(strict=True), (json.dumps(event) + "\n").encode())
    except (OSError, ValueError) as error:
        print(f"Fallback journal unavailable: {error}", file=sys.stderr)
        return 1
    print(banner)
    return 0


if __name__ == "__main__":
    sys.exit(main())
