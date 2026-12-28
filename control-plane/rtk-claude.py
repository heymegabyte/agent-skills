#!/usr/bin/env python3
"""Project completed Claude Bash stdout through the shared RTK filter."""

import argparse
import json
import os
import re
import stat
import sys
import time
from contextlib import contextmanager
from pathlib import Path

from rtk_artifacts import Artifacts
from rtk_output import MAX_BYTES, PATTERNS, command_family, present, receipt_provenance, run_binding


def append_observation(root, row):
    """Record allowlisted fields in the run's private recovery directory."""
    try:
        provenance = receipt_provenance(
            {
                "policy_sha256": os.environ.get("EMDASH_RTK_POLICY_SHA256"),
                "rtk_version": os.environ.get("EMDASH_RTK_VERSION"),
            }
        )
        binding = run_binding(os.environ.get("EMDASH_RTK_RUN_ID"), os.environ.get("EMDASH_RTK_RUN_SOURCE"))
        Artifacts(root).append("observations.jsonl", (json.dumps({**provenance, **binding, **row}) + "\n").encode())
    except OSError:
        pass


def record_observation(root, classification, family, raw_bytes, presented_bytes, elapsed_ms, *, persisted=False):
    append_observation(
        root,
        {
            "classification": classification,
            **({"persisted": True} if persisted else {}),
            "command_family": family,
            "raw_bytes": raw_bytes,
            "presented_bytes": presented_bytes,
            "presentation_ms": elapsed_ms,
        },
    )


SESSION_ID = re.compile(r"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")
PERSISTENCE_FIELDS = {"persistedOutputPath", "persistedOutputSize"}


@contextmanager
def open_native_artifact(path, private_tree):
    """Open a regular file below a user-controlled tree without following symlinks."""
    flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
    fd = os.open("/", flags | os.O_DIRECTORY)
    private = False
    try:
        for depth, part in enumerate(path.parts[1:-1], start=1):
            child = os.open(part, flags | os.O_DIRECTORY, dir_fd=fd)
            os.close(fd)
            fd = child
            if depth >= len(private_tree.parts) - 1:
                info = os.fstat(fd)
                if info.st_uid != os.getuid() or info.st_mode & 0o022:
                    raise PermissionError("Claude artifact directory is writable by other users")
                private |= not bool(info.st_mode & 0o077)
        with os.fdopen(os.open(path.name, flags, dir_fd=fd), "rb") as source:
            info = os.fstat(source.fileno())
            if (
                not stat.S_ISREG(info.st_mode)
                or info.st_uid != os.getuid()
                or info.st_mode & 0o022
                or (info.st_mode & 0o077 and not private)
            ):
                raise PermissionError("Claude artifact is not a private regular file")
            yield source, info
    finally:
        os.close(fd)


def read_persisted_stdout(event, result, prefix):
    """Read only a bounded, private native tool result belonging to this session."""
    session = event.get("session_id")
    transcript = event.get("transcript_path")
    filename = result.get("persistedOutputPath")
    size = result.get("persistedOutputSize")
    if (
        not isinstance(session, str)
        or not SESSION_ID.fullmatch(session)
        or not isinstance(transcript, str)
        or not isinstance(filename, str)
        or type(size) is not int
        or not len(prefix) < size <= MAX_BYTES
    ):
        return None
    projects = Path(os.environ.get("CLAUDE_CONFIG_DIR") or Path.home() / ".claude") / "projects"
    artifact = Path(filename)
    relative = artifact.relative_to(projects)
    if (
        not projects.is_absolute()
        or len(relative.parts) != 4
        or any(part == ".." for part in artifact.parts)
        or relative.parts[1:3] != (session, "tool-results")
        or not re.fullmatch(r"[A-Za-z0-9_-]{1,128}\.txt", artifact.name)
        or Path(transcript) != projects / relative.parts[0] / (session + ".jsonl")
    ):
        return None

    def read(source, info, links):
        if info.st_size != size:
            return None
        raw = source.read(size + 1)
        after = os.fstat(source.fileno())
        if (
            after.st_nlink == links
            and after.st_size == size
            and after.st_ctime_ns == info.st_ctime_ns
            and after.st_mtime_ns == info.st_mtime_ns
            and len(raw) == size
            and raw.startswith(prefix)
        ):
            return raw
        return None

    with open_native_artifact(artifact, projects) as (source, info):
        if info.st_nlink == 1 and not info.st_mode & 0o077:
            return read(source, info, 1)
        if sys.platform != "darwin" or info.st_nlink != 2:
            return None
        # Claude Code on macOS hard-links the task output into tool-results.
        task_root = Path("/private/tmp") / f"claude-{os.getuid()}"
        task = task_root / relative.parts[0] / session / "tasks" / (artifact.stem + ".output")
        with open_native_artifact(task, task_root) as (original, task_info):
            if task_info.st_nlink != 2 or not os.path.samestat(info, task_info):
                return None
            raw = read(source, info, 2)
            if os.fstat(original.fileno()).st_nlink == 2:
                return raw
    return None


def gateway_owns_hook():
    if os.environ.get("EMDASH_RTK_CLAUDE_RECEIPTS") != "1":
        return False
    hook, binary, recovery = (
        Path(os.environ.get(name, ""))
        for name in (
            "EMDASH_RTK_CLAUDE_HOOK",
            "EMDASH_RTK_CLAUDE_BIN",
            "EMDASH_RTK_CLAUDE_RECOVERY",
        )
    )
    return (
        hook.is_absolute()
        and hook.is_file()
        and hook.resolve() != Path(__file__).resolve()
        and binary.is_absolute()
        and binary.is_file()
        and os.access(binary, os.X_OK)
        and recovery.is_absolute()
    )


def unique_fields(pairs):
    fields = dict(pairs)
    if len(fields) != len(pairs):
        raise ValueError("Duplicate hook event field")
    return fields


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--store-root", type=Path)
    parser.add_argument("--rtk", type=Path)
    parser.add_argument("--yield-to-gateway", action="store_true")
    args = parser.parse_args()
    if os.environ.get("RTK_DISABLED") == "1":
        return
    if args.store_root and os.environ.get("EMDASH_RTK_STORE"):
        return  # Process-scoped launcher owns this hook.
    try:
        if args.yield_to_gateway and gateway_owns_hook():
            return
        payload = sys.stdin.buffer.read(2 * MAX_BYTES + 1)
        if len(payload) > 2 * MAX_BYTES:
            return
        event = json.loads(payload, object_pairs_hook=unique_fields)
        if event.get("tool_name") != "Bash":
            return
        event_name = event.get("hook_event_name")
        receipts = args.store_root and os.environ.get("EMDASH_RTK_CLAUDE_RECEIPTS") == "1"
        if event_name == "PostToolUseFailure":
            session = event.get("session_id")
            identity = event.get("tool_use_id")
            if (
                receipts
                and args.store_root.is_absolute()
                and isinstance(session, str)
                and SESSION_ID.fullmatch(session)
                and isinstance(identity, str)
                and 0 < len(identity) <= 128
            ):
                interrupted = event.get("is_interrupt")
                append_observation(
                    args.store_root,
                    {
                        "event": "native_bash_failure",
                        "interrupted": interrupted if type(interrupted) is bool else None,
                    },
                )
            return
        if event_name != "PostToolUse":
            return
        result = event.get("tool_response")
        command = event.get("tool_input", {}).get("command")
        if not isinstance(result, dict) or not isinstance(command, str):
            return
        stdout = result.get("stdout")
        if (
            not isinstance(stdout, str)
            or result.get("stderr") != ""
            or result.get("interrupted") is not False
            or result.get("isImage") is not False
            or result.get("noOutputExpected", False) is not False
            or any(
                key not in ({"stdout", "stderr", "interrupted", "isImage", "noOutputExpected"} | PERSISTENCE_FIELDS)
                for key in result
            )
        ):
            return
        binary = args.rtk or Path(os.environ.get("EMDASH_RTK_BIN", ""))
        directory = Path(os.environ.get("EMDASH_RTK_STORE", ""))
        session = None
        if args.store_root:
            session = event.get("session_id")
            if not args.store_root.is_absolute() or not isinstance(session, str) or not SESSION_ID.fullmatch(session):
                return
            directory = Artifacts(args.store_root).directory / session
        if not binary.is_absolute() or not directory.is_absolute():
            return

        def retain(data):
            return Artifacts(directory).retain(data)

        start = time.monotonic_ns()
        raw = stdout.encode()
        prefix_size = len(raw)
        persisted = bool(PERSISTENCE_FIELDS & result.keys())
        family = command_family(command)

        def observe_native_persistence():
            size = result.get("persistedOutputSize")
            if (
                receipts
                and isinstance(result.get("persistedOutputPath"), str)
                and type(size) is int
                and prefix_size < size <= 2**31 - 1
            ):
                record_observation(args.store_root, "native_persisted", family, 0, 0, 0, persisted=True)

        if persisted:
            if not raw or not any(pattern.fullmatch(command) for pattern, _ in PATTERNS):
                observe_native_persistence()
                return
            try:
                raw = read_persisted_stdout(event, result, raw)
            except (OSError, ValueError):
                raw = None
            if raw is None:
                observe_native_persistence()
                return
        output, status = present(
            command,
            raw,
            exit_code=0,
            truncated=False,
            binary=binary,
            retain=retain,
            recovery_store=directory,
            preview_limit=1900 if persisted else None,
        )
        if status == "filtered":
            if session:
                output += f"Recovery session: {session}\n".encode()
                if len(output) >= len(raw):
                    output, status = raw, "unchanged"
        # Claude already sends a bounded native preview for persisted output.
        if persisted and (status != "filtered" or len(output) >= 2048):
            observe_native_persistence()
            return
        if receipts:
            record_observation(
                args.store_root,
                status,
                family,
                len(raw),
                len(output),
                (time.monotonic_ns() - start) // 1_000_000,
                persisted=persisted,
            )
        if status == "filtered":
            print(
                json.dumps(
                    {
                        "hookSpecificOutput": {
                            "hookEventName": "PostToolUse",
                            "updatedToolOutput": {
                                **{key: value for key, value in result.items() if key not in PERSISTENCE_FIELDS},
                                "stdout": output.decode(),
                            },
                        },
                    }
                )
            )
    except (OSError, ValueError, AttributeError, RecursionError, TypeError):
        return


if __name__ == "__main__":
    main()
