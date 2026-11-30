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


class Artifacts:
    def __init__(self, directory):
        self.directory = Path(directory)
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
