"""Private, bounded storage for original output retained by RTK adapters."""

import fcntl
import os
import re
import stat
import time
import uuid
from contextlib import ExitStack, contextmanager
from pathlib import Path

MAX_TOTAL_BYTES = 16 * 1024 * 1024
MAX_ARTIFACTS = 128
LIFETIME_SECONDS = 24 * 60 * 60
ARTIFACT = re.compile(r"[0-9a-f]{32}")
RECOVERY_JOURNAL = ".recovery-bytes"
MAX_RECOVERY_JOURNAL_BYTES = 4096


SAFE = os.O_NOFOLLOW | os.O_NONBLOCK
DIRECTORY = SAFE | os.O_RDONLY | os.O_DIRECTORY


def validate_file(info, *, legacy_pid=False):
    mask = 0o022 if legacy_pid else 0o077
    if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1 or info.st_uid != os.getuid() or info.st_mode & mask:
        raise PermissionError("Unsafe RTK store entry")


def stable_read(source, limit, *, legacy_pid=False, check_expiry=False):
    info = os.fstat(source.fileno())
    validate_file(info, legacy_pid=legacy_pid)
    if check_expiry and time.time() - info.st_mtime >= LIFETIME_SECONDS:
        raise OSError("RTK artifact expired")
    if info.st_size > limit:
        raise OSError("RTK file exceeds recovery limit")
    data = source.read(info.st_size + 1)
    after = os.fstat(source.fileno())
    validate_file(after, legacy_pid=legacy_pid)
    if (
        len(data) != info.st_size
        or after.st_size != info.st_size
        or after.st_mtime_ns != info.st_mtime_ns
        or after.st_ctime_ns != info.st_ctime_ns
    ):
        raise OSError("RTK file changed during recovery")
    return data


@contextmanager
def locked_directory(fd, *, exclusive=False):
    try:
        info = os.fstat(fd)
        if info.st_uid != os.getuid() or info.st_mode & 0o077:
            raise PermissionError("Unsafe RTK directory")
        fcntl.flock(fd, (fcntl.LOCK_EX if exclusive else fcntl.LOCK_SH) | fcntl.LOCK_NB)
        yield fd
    finally:
        os.close(fd)


class Artifacts:
    def __init__(self, directory, *, create=True):
        self.directory = Path(directory)
        if create:
            self.directory.mkdir(mode=0o700, exist_ok=True)
        self.identity = info = self.directory.lstat()
        if not stat.S_ISDIR(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
            raise PermissionError("RTK artifact directory must be private and owned by the current user")

    @contextmanager
    def opened(self):
        with locked_directory(os.open(self.directory, DIRECTORY)) as fd:
            if not os.path.samestat(self.identity, os.fstat(fd)):
                raise PermissionError("RTK store replaced")
            yield fd

    def retain(self, data):
        if len(data) > MAX_TOTAL_BYTES:
            raise OSError("RTK artifact retention limit reached")
        flags = os.O_CREAT | os.O_RDWR | SAFE
        with self.opened() as fd, os.fdopen(os.open(".lock", flags, 0o600, dir_fd=fd), "rb+") as lock:
            validate_file(os.fstat(lock.fileno()))
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            count = total = 0
            for path in os.listdir(fd):
                if not ARTIFACT.fullmatch(path):
                    continue
                info = os.stat(path, dir_fd=fd, follow_symlinks=False)
                validate_file(info)
                if time.time() - info.st_mtime >= LIFETIME_SECONDS:
                    os.unlink(path, dir_fd=fd)
                    continue
                count += 1
                total += info.st_size
            if count >= MAX_ARTIFACTS or total + len(data) > MAX_TOTAL_BYTES:
                raise OSError("RTK artifact retention limit reached")
            reference = uuid.uuid4().hex
            flags = os.O_CREAT | os.O_EXCL | os.O_WRONLY | os.O_NOFOLLOW
            with os.fdopen(os.open(reference, flags, 0o600, dir_fd=fd), "wb") as output:
                try:
                    output.write(data)
                    output.flush()
                    os.fsync(output.fileno())
                except OSError:
                    os.unlink(reference, dir_fd=fd)
                    raise
            return reference

    def append(self, name, row):
        limits = {RECOVERY_JOURNAL: MAX_RECOVERY_JOURNAL_BYTES, "observations.jsonl": 65536}
        limit = limits[name]
        flags = os.O_CREAT | os.O_APPEND | os.O_RDWR | SAFE
        try:
            with self.opened() as fd, os.fdopen(os.open(name, flags, 0o600, dir_fd=fd), "ab+", buffering=0) as stream:
                fcntl.flock(stream, fcntl.LOCK_EX | fcntl.LOCK_NB)
                info = os.fstat(stream.fileno())
                validate_file(info)
                if info.st_size + len(row) > limit:
                    return
                if info.st_size and os.pread(stream.fileno(), 1, info.st_size - 1) != b"\n":
                    return
                if stream.write(row) != len(row):
                    stream.truncate(info.st_size)
        except OSError:
            pass

    def record_recovery(self, size):
        if type(size) is int and 0 <= size <= MAX_TOTAL_BYTES:
            self.append(RECOVERY_JOURNAL, f"{size}\n".encode("ascii"))

    def recovery_stats(self):
        with self.opened() as fd:
            try:
                source = os.open(RECOVERY_JOURNAL, os.O_RDONLY | SAFE, dir_fd=fd)
            except FileNotFoundError:
                return None
            with os.fdopen(source, "rb") as stream:
                fcntl.flock(stream, fcntl.LOCK_SH | fcntl.LOCK_NB)
                data = stable_read(stream, MAX_RECOVERY_JOURNAL_BYTES)
        if len(data) > MAX_RECOVERY_JOURNAL_BYTES or not re.fullmatch(rb"(?:[0-9]{1,8}\n)*", data):
            raise ValueError("Invalid RTK recovery journal")
        sizes = [int(row) for row in data.splitlines()]
        if any(size > MAX_TOTAL_BYTES for size in sizes):
            raise ValueError("Invalid RTK recovery byte count")
        return {"observed_retrievals": len(sizes), "observed_returned_bytes": sum(sizes)}

    def recover(self, reference):
        if not isinstance(reference, str) or not ARTIFACT.fullmatch(reference):
            raise ValueError("Invalid RTK artifact reference")
        with self.opened() as fd, os.fdopen(os.open(reference, os.O_RDONLY | SAFE, dir_fd=fd), "rb") as source:
            return stable_read(source, MAX_TOTAL_BYTES, check_expiry=True)


def create_run(directory, pid):
    if type(pid) is not int or not 0 < pid < 10**9:
        raise ValueError("Invalid RTK owner PID")
    root = Artifacts(directory)
    name = "run-" + uuid.uuid4().hex[:8]
    with root.opened() as parent:
        os.mkdir(name, 0o700, dir_fd=parent)
        with locked_directory(os.open(name, DIRECTORY, dir_fd=parent)) as fd:
            flags = os.O_CREAT | os.O_EXCL | os.O_WRONLY | SAFE
            with os.fdopen(os.open(".owner-pid", flags, 0o600, dir_fd=fd), "wb") as marker:
                marker.write(f"{pid}\n".encode("ascii"))
    return root.directory / name


def prune_run(parent, name, cutoff):
    with locked_directory(os.open(name, DIRECTORY, dir_fd=parent), exclusive=True) as fd, ExitStack() as stack:
        identity = os.fstat(fd)
        if identity.st_mtime > cutoff:
            return False
        entries = os.listdir(fd)
        if ".lock" in entries:
            lock = stack.enter_context(os.fdopen(os.open(".lock", SAFE | os.O_RDONLY, dir_fd=fd), "rb"))
            validate_file(os.fstat(lock.fileno()))
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        with os.fdopen(os.open(".owner-pid", SAFE | os.O_RDONLY, dir_fd=fd), "rb") as owner:
            pid = stable_read(owner, 10, legacy_pid=True)
        if not re.fullmatch(rb"[1-9][0-9]{0,8}\n?", pid):
            return False
        try:
            os.kill(int(pid), 0)
        except ProcessLookupError:
            pass
        else:
            return False
        for entry in entries:
            if entry not in {".owner-pid", ".lock", RECOVERY_JOURNAL} and not ARTIFACT.fullmatch(entry):
                return False
            info = os.stat(entry, dir_fd=fd, follow_symlinks=False)
            validate_file(info, legacy_pid=entry == ".owner-pid")
            if info.st_mtime > cutoff:
                return False
        if not os.path.samestat(identity, os.stat(name, dir_fd=parent, follow_symlinks=False)):
            return False
        for entry in entries:
            os.unlink(entry, dir_fd=fd)
        os.rmdir(name, dir_fd=parent)
        return True


def prune_runs(directory):
    try:
        root = Artifacts(directory, create=False)
    except FileNotFoundError:
        return 0
    cutoff = time.time() - LIFETIME_SECONDS
    removed = 0
    with root.opened() as parent:
        for name in os.listdir(parent):
            if re.fullmatch(r"run-[a-z0-9_]{8}", name):
                try:
                    removed += prune_run(parent, name, cutoff)
                except (OSError, OverflowError):
                    continue
    return removed
