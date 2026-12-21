#!/usr/bin/env python3
"""Publish the same fallback event to the caller and its private journal."""

import argparse
import fcntl
import json
import os
import stat
import sys
from datetime import UTC, datetime
from pathlib import Path

ROUTES = {
    "ruflo": ("direct_agent_loop",),
    "serena": ("codebase_memory_or_rg",),
    "codebase_memory": ("serena_or_grep", "broader_test_suite"),
    "context_mode": ("bounded_read",),
    "cognee": ("xerj_or_local_docs",),
    "xerj": ("rg_or_cognee",),
    "rtx": ("cloud_llm", "cloud_or_cpu"),
}


MAX_EVENT_BYTES = 65536


def check_tail(fd, size):
    if not size:
        return
    offset = max(0, size - MAX_EVENT_BYTES - 1)
    tail = os.pread(fd, size - offset, offset)
    if len(tail) != size - offset or not tail.endswith(b"\n"):
        raise ValueError("incomplete fallback journal")
    boundary = tail.rfind(b"\n", 0, len(tail) - 1)
    if boundary < 0 and size > MAX_EVENT_BYTES:
        raise ValueError("oversized fallback journal entry")
    event = json.loads(tail[boundary + 1 :].decode("utf-8"))
    if not isinstance(event, dict) or not isinstance(event.get("banner"), str):
        raise ValueError("invalid fallback journal entry")


def append_event(workspace, payload):
    if len(payload) > MAX_EVENT_BYTES:
        raise ValueError("oversized fallback journal entry")
    directory = workspace / ".ruflo"
    directory.mkdir(mode=0o700, exist_ok=True)
    directory_fd = os.open(directory, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        directory_info = os.fstat(directory_fd)
        if directory_info.st_uid != os.getuid() or directory_info.st_mode & 0o022:
            raise ValueError("fallback directory must be owned by the caller and protected from other writers")
        # Concurrent first opens can race before the journal has an inode to lock.
        fcntl.flock(directory_fd, fcntl.LOCK_EX)
        descriptor = os.open(
            "fallbacks.jsonl",
            os.O_CREAT | os.O_APPEND | os.O_RDWR | os.O_NOFOLLOW | os.O_NONBLOCK,
            0o600,
            dir_fd=directory_fd,
        )
        with os.fdopen(descriptor, "a+b") as journal:
            fcntl.flock(journal, fcntl.LOCK_EX)
            info = os.fstat(descriptor)
            if (
                not stat.S_ISREG(info.st_mode)
                or info.st_uid != os.getuid()
                or info.st_mode & 0o077
                or info.st_nlink != 1
            ):
                raise ValueError("fallback journal must be a private regular file")
            check_tail(descriptor, info.st_size)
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
        "timestamp": datetime.now(UTC).isoformat(),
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
    except (OSError, ValueError, RecursionError) as error:
        print(f"Fallback journal unavailable: {error}", file=sys.stderr)
        return 1
    print(banner)
    return 0


if __name__ == "__main__":
    sys.exit(main())
