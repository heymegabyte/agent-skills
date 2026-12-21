#!/usr/bin/env python3
"""Atomically exchange a verified Linux checkout and its rollback slot."""

import argparse
import ctypes
import fcntl
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path


def require_no_linked_worktrees(path):
    """Even a stale registration can belong to an offline worktree."""
    git_dir = path / ".git"
    if not git_dir.is_dir() or git_dir.is_symlink():
        raise ValueError("checkout must have a self-contained Git directory")

    try:
        fd = os.open(git_dir / "worktrees", os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    except FileNotFoundError:
        return
    except OSError as error:
        raise ValueError("cannot verify absence of linked worktrees") from error
    try:
        with os.scandir(fd) as entries:
            if next(entries, None) is not None:
                raise ValueError("checkout has registered linked worktrees")
    finally:
        os.close(fd)


def git_checkout(path, expected, *, clean=True):
    require_no_linked_worktrees(path)

    def git(*args):
        return subprocess.check_output(
            ["git", "--no-optional-locks", "-C", path, *args],
            stderr=subprocess.DEVNULL,
            timeout=15,
        )

    common = path / os.fsdecode(git("rev-parse", "--git-common-dir").rstrip(b"\n"))
    if not common.samefile(path / ".git"):
        raise ValueError("checkout must have a self-contained Git directory")
    top = Path(os.fsdecode(git("rev-parse", "--show-toplevel").rstrip(b"\n")))
    if not top.samefile(path) or git("rev-parse", "HEAD").strip().decode() != expected:
        raise ValueError("checkout or revision did not match")
    if clean and git(
        "status", "--porcelain=v1", "--untracked-files=normal", "--ignored=matching", "--ignore-submodules=none"
    ):
        raise ValueError("checkout contains local work")


def exchange(left, right):
    libc = ctypes.CDLL(None, use_errno=True)
    renameat2 = getattr(libc, "renameat2", None)
    args = (-100, os.fsencode(left), -100, os.fsencode(right), 2)  # AT_FDCWD, RENAME_EXCHANGE
    if renameat2 is not None:
        renameat2.argtypes = [ctypes.c_int, ctypes.c_char_p, ctypes.c_int, ctypes.c_char_p, ctypes.c_uint]
        renameat2.restype = ctypes.c_int
        result = renameat2(*args)
    else:
        # Some Linux libcs expose only syscall(2). Never emulate exchange with separate renames.
        syscall = getattr(libc, "syscall", None)
        number = {"aarch64": 276, "x86_64": 316}.get(os.uname().machine)
        if (
            sys.platform != "linux"
            or ctypes.sizeof(ctypes.c_long) != 8
            or ctypes.sizeof(ctypes.c_void_p) != 8
            or number is None
            or syscall is None
        ):
            raise ValueError("atomic directory exchange is unavailable")
        syscall.argtypes = [ctypes.c_long]
        syscall.restype = ctypes.c_long
        result = syscall(number, *args)
    if result:
        code = ctypes.get_errno()
        raise OSError(code, os.strerror(code))


def private_directory(path):
    if path.is_symlink() or not path.is_dir():
        return False
    info = path.stat()
    return info.st_uid == os.getuid() and not info.st_mode & 0o077


def require_managed_alias(path, revisions, expected):
    if not path.is_symlink():
        return
    retained = revisions / expected
    if (
        path.readlink() != retained
        or not private_directory(revisions)
        or retained.is_symlink()
        or not retained.is_dir()
    ):
        raise ValueError("unmanaged checkout alias")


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
    revisions = repos / ".agent-skills-revisions"
    backups = repos / ".agent-skills-rollbacks"

    def installed_selects_canonical():
        return link.is_symlink() and canonical.is_dir() and link.readlink() == canonical and link.samefile(canonical)

    if not installed_selects_canonical():
        raise ValueError("installed link does not select the canonical checkout")
    require_managed_alias(canonical, revisions, previous)
    git_checkout(canonical, previous)
    backups.mkdir(mode=0o700, exist_ok=True)
    if not private_directory(backups):
        raise ValueError("rollback directory is not private")
    with os.fdopen(os.open(backups / ".lock", os.O_WRONLY | os.O_CREAT | os.O_NOFOLLOW, 0o600), "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        if not installed_selects_canonical():
            raise ValueError("installed link changed before exchange")
        git_checkout(canonical, previous)
        if rollback:
            if not private_directory(backups / rollback):
                raise ValueError("invalid rollback directory")
            incoming = backups / rollback / "checkout"
            require_managed_alias(incoming, revisions, revision)
            git_checkout(incoming, revision, clean=False)
        else:
            incoming = revisions / revision
            if not private_directory(revisions) or incoming.is_symlink():
                raise ValueError("invalid staged checkout")
            git_checkout(incoming, revision)
        # Recheck the installation and both participants after candidate verification.
        if not installed_selects_canonical():
            raise ValueError("installed link changed before exchange")
        require_managed_alias(canonical, revisions, previous)
        if rollback:
            if not private_directory(incoming.parent):
                raise ValueError("invalid rollback directory")
            require_managed_alias(incoming, revisions, revision)
        elif incoming.is_symlink() or not private_directory(revisions):
            raise ValueError("invalid staged checkout")
        require_no_linked_worktrees(canonical)
        require_no_linked_worktrees(incoming)
        slot = incoming if rollback else Path(tempfile.mkdtemp(prefix="switch-", dir=backups)) / "checkout"
        exchanged = False
        try:
            if not rollback:
                slot.symlink_to(incoming, target_is_directory=True)
            exchange(canonical, slot)
            exchanged = True
            if not installed_selects_canonical():
                raise ValueError("installed link changed during exchange")
            require_managed_alias(canonical, revisions, revision)
            require_managed_alias(slot, revisions, previous)
            git_checkout(canonical, revision, clean=False)
            git_checkout(slot, previous, clean=False)
        except (OSError, ValueError, subprocess.SubprocessError):
            if exchanged:
                exchange(canonical, slot)
            # Never discard a saved checkout, even if recovery was incomplete.
            if not rollback and slot.is_symlink() and slot.readlink() == incoming:
                slot.unlink()
                slot.parent.rmdir()
            raise
        return {
            "state": "rolled-back" if rollback else "activated",
            "revision": revision,
            "previous_revision": previous,
            "slot": slot.parent.name,
        }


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
