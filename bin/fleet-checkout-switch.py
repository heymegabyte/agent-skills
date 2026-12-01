#!/usr/bin/env python3
"""Atomically exchange a verified Linux checkout and its rollback slot."""

import argparse
import ctypes
import fcntl
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile


def git_checkout(path, expected, *, clean=True):
    git_dir = path / ".git"
    if not git_dir.is_dir() or git_dir.is_symlink():
        raise ValueError("checkout must have a self-contained Git directory")

    def git(*args):
        return subprocess.check_output(
            ["git", "--no-optional-locks", "-C", path, *args],
            stderr=subprocess.DEVNULL, timeout=15,
        )

    top = Path(os.fsdecode(git("rev-parse", "--show-toplevel").rstrip(b"\n")))
    if not top.samefile(path) or git("rev-parse", "HEAD").strip().decode() != expected:
        raise ValueError("checkout or revision did not match")
    if clean and git("status", "--porcelain=v1", "--untracked-files=normal",
                     "--ignored=matching", "--ignore-submodules=none"):
        raise ValueError("checkout contains local work")


def exchange(left, right):
    libc = ctypes.CDLL(None, use_errno=True)
    renameat2 = getattr(libc, "renameat2", None)
    if renameat2 is None:
        raise ValueError("atomic directory exchange is unavailable")
    renameat2.argtypes = [ctypes.c_int, ctypes.c_char_p, ctypes.c_int, ctypes.c_char_p, ctypes.c_uint]
    renameat2.restype = ctypes.c_int
    at_fdcwd = -100
    rename_exchange = 2
    if renameat2(at_fdcwd, os.fsencode(left), at_fdcwd, os.fsencode(right), rename_exchange):
        code = ctypes.get_errno()
        raise OSError(code, os.strerror(code))


def switch(home, revision, previous, rollback=None):
    if sys.platform != "linux":
        raise ValueError("fleet checkout exchange requires Linux")
    if revision == previous or not all(re.fullmatch(r"[0-9a-f]{40}", x) for x in (revision, previous)):
        raise ValueError("supply two distinct full Git revisions")
    if rollback and not re.fullmatch(r"switch-[a-zA-Z0-9_]{8}", rollback):
        raise ValueError("invalid rollback slot")

    repos = home / "ai/repos"
    canonical = repos / "agent-skills"
    link = home / ".agentskills"
    backups = repos / ".agent-skills-rollbacks"
    def installed_selects_canonical():
        return (link.is_symlink() and canonical.is_dir()
                and Path(os.path.abspath(link.parent / link.readlink())) == canonical
                and link.samefile(canonical))

    if not installed_selects_canonical():
        raise ValueError("installed link does not select the canonical checkout")
    git_checkout(canonical, previous)
    backups.mkdir(mode=0o700, exist_ok=True)
    if backups.is_symlink() or backups.stat().st_uid != os.getuid() or backups.stat().st_mode & 0o077:
        raise ValueError("rollback directory is not private")
    with os.fdopen(os.open(backups / ".lock", os.O_WRONLY | os.O_CREAT | os.O_NOFOLLOW, 0o600), "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        if not installed_selects_canonical():
            raise ValueError("installed link changed before exchange")
        git_checkout(canonical, previous)
        if rollback:
            if (backups / rollback).is_symlink():
                raise ValueError("invalid rollback directory")
            slot = backups / rollback / "checkout"
            git_checkout(slot, revision, clean=False)
        else:
            retained = repos / ".agent-skills-revisions" / revision
            if (retained.parent.is_symlink() or retained.is_symlink()
                    or retained.parent.stat().st_uid != os.getuid()
                    or retained.parent.stat().st_mode & 0o077):
                raise ValueError("invalid staged checkout")
            git_checkout(retained, revision)
            slot = Path(tempfile.mkdtemp(prefix="switch-", dir=backups)) / "checkout"
            slot.symlink_to(retained, target_is_directory=True)
        exchange(canonical, slot)
        try:
            git_checkout(canonical, revision, clean=False)
            git_checkout(slot, previous, clean=False)
        except (OSError, ValueError, subprocess.SubprocessError):
            exchange(canonical, slot)
            raise
        return {"state": "rolled-back" if rollback else "activated", "revision": revision,
                "previous_revision": previous, "slot": slot.parent.name}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--revision", required=True)
    parser.add_argument("--previous-revision", required=True)
    parser.add_argument("--rollback-slot")
    args = parser.parse_args()
    try:
        receipt = switch(Path.home(), args.revision, args.previous_revision, args.rollback_slot)
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        parser.exit(1, f"Fleet checkout switch stopped: {error}\n")
    print(json.dumps(receipt))


if __name__ == "__main__":
    main()
