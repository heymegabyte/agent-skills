"""Local terminal and file protections for interactive fleet enrollment."""

import getpass
import os
import secrets
import sys
import warnings
from contextlib import ExitStack, contextmanager
from pathlib import Path


def require_terminal():
    if not sys.stdin.isatty():
        raise SystemExit("Enrollment requires an interactive terminal.")


def hidden(prompt):
    require_terminal()
    with warnings.catch_warnings():
        warnings.simplefilter("error", getpass.GetPassWarning)
        try:
            value = getpass.getpass(prompt)
        except getpass.GetPassWarning:
            raise SystemExit("Terminal echo could not be disabled.") from None
    if not value.strip():
        raise SystemExit("A nonempty secret is required.")
    return value


@contextmanager
def destination(*, local=False):
    require_terminal()
    home = Path.home()
    if not home.is_absolute() or home == Path("/"):
        raise SystemExit("Expected a user home directory.")
    flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
    with ExitStack() as stack:
        parent = os.open(home, flags)
        stack.callback(os.close, parent)
        parts = [".config", "agent-fleet"]
        if local:
            parts.append("secrets")
        for part in parts:
            try:
                os.mkdir(part, 0o700, dir_fd=parent)
            except FileExistsError:
                pass
            parent = os.open(part, flags, dir_fd=parent)
            stack.callback(os.close, parent)
            info = os.fstat(parent)
            forbidden = 0o077 if part == "secrets" else 0o022
            if info.st_uid != os.getuid() or info.st_mode & forbidden:
                raise SystemExit("Check ownership and permissions of the fleet configuration directories.")
        yield parent


def require_absent(directory, *names):
    for name in names:
        try:
            os.stat(name, dir_fd=directory, follow_symlinks=False)
        except FileNotFoundError:
            continue
        raise SystemExit("Enrollment file already exists. Rotate credentials explicitly.")


def remove_own(directory, name, original):
    try:
        current = os.stat(name, dir_fd=directory, follow_symlinks=False)
        if os.path.samestat(current, original):
            os.unlink(name, dir_fd=directory)
    except FileNotFoundError:
        pass


def publish(directory, files):
    """Link fully written files in order without replacing competing entries."""
    with ExitStack() as rollback:
        for name, text in files:
            temporary = ".enroll-" + secrets.token_hex(16)
            fd = os.open(temporary, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600, dir_fd=directory)
            info = os.fstat(fd)
            try:
                with os.fdopen(fd, "w", encoding="utf-8") as stream:
                    stream.write(text)
                    stream.flush()
                    os.fsync(stream.fileno())
                os.link(temporary, name, src_dir_fd=directory, dst_dir_fd=directory, follow_symlinks=False)
                rollback.callback(remove_own, directory, name, info)
            finally:
                remove_own(directory, temporary, info)
        rollback.pop_all()


def run(action):
    try:
        action()
    except (EOFError, KeyboardInterrupt, OSError, ValueError):
        raise SystemExit("Enrollment did not finish. Check terminal and protected file state.") from None
