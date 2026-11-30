"""Private, bounded storage for original output retained by RTK adapters."""

import fcntl
import os
import re
import stat
import time
import uuid
from pathlib import Path

MAX_TOTAL_BYTES = 16 * 1024 * 1024
MAX_ARTIFACTS = 128
LIFETIME_SECONDS = 24 * 60 * 60
ARTIFACT = re.compile(r"[0-9a-f]{32}")
RECOVERY_JOURNAL = ".recovery-bytes"
MAX_RECOVERY_JOURNAL_BYTES = 4096


class Artifacts:
    def __init__(self, directory, *, create=True):
        self.directory = Path(directory)
        if create:
            self.directory.mkdir(mode=0o700, exist_ok=True)
        info = self.directory.lstat()
        if not stat.S_ISDIR(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
            raise PermissionError("RTK artifact directory must be private and owned by the current user")

    def retain(self, data):
        flags = os.O_CREAT | os.O_RDWR | os.O_NOFOLLOW | os.O_NONBLOCK
        with os.fdopen(os.open(self.directory / ".lock", flags, 0o600), "rb+") as lock:
            if not stat.S_ISREG(os.fstat(lock.fileno()).st_mode):
                raise OSError("Invalid RTK artifact lock")
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            count = total = 0
            for path in self.directory.iterdir():
                if not ARTIFACT.fullmatch(path.name):
                    continue
                info = path.lstat()
                if not stat.S_ISREG(info.st_mode):
                    raise OSError("Invalid entry in RTK artifact directory")
                if time.time() - info.st_mtime >= LIFETIME_SECONDS:
                    path.unlink()
                    continue
                count += 1
                total += info.st_size
            if count >= MAX_ARTIFACTS or total + len(data) > MAX_TOTAL_BYTES:
                raise OSError("RTK artifact retention limit reached")
            reference = uuid.uuid4().hex
            target = self.directory / reference
            flags = os.O_CREAT | os.O_EXCL | os.O_WRONLY | os.O_NOFOLLOW
            with os.fdopen(os.open(target, flags, 0o600), "wb") as output:
                try:
                    output.write(data)
                    output.flush()
                    os.fsync(output.fileno())
                except OSError:
                    target.unlink(missing_ok=True)
                    raise
            return reference

    def record_recovery(self, size):
        row = f"{size}\n".encode("ascii")
        flags = os.O_CREAT | os.O_APPEND | os.O_WRONLY | os.O_NOFOLLOW | os.O_NONBLOCK
        try:
            with os.fdopen(os.open(self.directory / RECOVERY_JOURNAL, flags, 0o600), "ab", buffering=0) as stream:
                fcntl.flock(stream, fcntl.LOCK_EX | fcntl.LOCK_NB)
                info = os.fstat(stream.fileno())
                if (stat.S_ISREG(info.st_mode) and info.st_uid == os.getuid()
                        and not info.st_mode & 0o077 and info.st_size + len(row) <= MAX_RECOVERY_JOURNAL_BYTES):
                    stream.write(row)
        except OSError:
            pass

    def recovery_stats(self):
        flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
        try:
            source = os.open(self.directory / RECOVERY_JOURNAL, flags)
        except FileNotFoundError:
            return None
        with os.fdopen(source, "rb") as stream:
            info = os.fstat(stream.fileno())
            if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
                raise PermissionError("RTK recovery journal must be a private regular file")
            fcntl.flock(stream, fcntl.LOCK_SH | fcntl.LOCK_NB)
            data = stream.read(MAX_RECOVERY_JOURNAL_BYTES + 1)
        if len(data) > MAX_RECOVERY_JOURNAL_BYTES or not re.fullmatch(rb"(?:[0-9]{1,8}\n)*", data):
            raise ValueError("Invalid RTK recovery journal")
        sizes = [int(row) for row in data.splitlines()]
        if any(size > MAX_TOTAL_BYTES for size in sizes):
            raise ValueError("Invalid RTK recovery byte count")
        return {"observed_retrievals": len(sizes), "observed_returned_bytes": sum(sizes)}

    def recover(self, reference):
        if not ARTIFACT.fullmatch(reference):
            raise ValueError("Invalid RTK artifact reference")
        flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
        with os.fdopen(os.open(self.directory / reference, flags), "rb") as source:
            info = os.fstat(source.fileno())
            if not stat.S_ISREG(info.st_mode) or info.st_mode & 0o077 or info.st_uid != os.getuid():
                raise PermissionError("RTK artifact must be a private regular file")
            if time.time() - info.st_mtime >= LIFETIME_SECONDS:
                raise OSError("RTK artifact expired")
            if info.st_size > MAX_TOTAL_BYTES:
                raise OSError("RTK artifact exceeds recovery limit")
            data = source.read(MAX_TOTAL_BYTES + 1)
            if len(data) > MAX_TOTAL_BYTES:
                raise OSError("RTK artifact exceeds recovery limit")
            return data


def create_run(directory, pid):
    import tempfile

    root = Artifacts(directory)
    store = Path(tempfile.mkdtemp(prefix="run-", dir=root.directory))
    (store / ".owner-pid").write_text(f"{pid}\n", encoding="ascii")
    return store


def prune_runs(directory):
    try:
        root = Artifacts(directory, create=False)
    except FileNotFoundError:
        return 0
    cutoff = time.time() - LIFETIME_SECONDS
    removed = 0
    for candidate in root.directory.iterdir():
        if not re.fullmatch(r"run-[a-z0-9_]{8}", candidate.name):
            continue
        try:
            info = candidate.lstat()
            if (not stat.S_ISDIR(info.st_mode) or info.st_uid != os.getuid()
                    or info.st_mode & 0o077 or info.st_mtime > cutoff):
                continue
            marker = candidate / ".owner-pid"
            flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
            with os.fdopen(os.open(marker, flags), "rb") as owner:
                if not stat.S_ISREG(os.fstat(owner.fileno()).st_mode):
                    continue
                encoded_pid = owner.read(32).strip()
            if not re.fullmatch(rb"[1-9][0-9]{0,8}", encoded_pid):
                continue
            try:
                os.kill(int(encoded_pid), 0)
            except ProcessLookupError:
                pass
            else:
                continue
            entries = list(candidate.iterdir())
            if any(
                (entry.name not in {".owner-pid", ".lock", RECOVERY_JOURNAL} and not ARTIFACT.fullmatch(entry.name))
                or not stat.S_ISREG(entry.lstat().st_mode)
                or entry.lstat().st_mtime > cutoff
                for entry in entries
            ):
                continue
            for entry in entries:
                entry.unlink()
            candidate.rmdir()
            removed += 1
        except (OSError, OverflowError):
            continue
    return removed
