"""Shared release checks for Linux runner preparation and registration."""

import fcntl
import hashlib
import os
import platform
import re
import stat
import tarfile
import tempfile
import urllib.request
from contextlib import contextmanager
from pathlib import Path
from urllib.parse import urlsplit

MAX_ARCHIVE = 512 * 1024 * 1024


def positive(value):
    if type(value) is not int or value <= 0:
        raise ValueError("Expected a positive integer ID")
    return value


def architecture():
    arch = {"x86_64": "x64", "aarch64": "arm64"}.get(platform.machine())
    if platform.system() != "Linux" or not arch or not hasattr(tarfile, "data_filter"):
        raise ValueError("Linux x64/arm64 and tar data filters required")
    return arch


def private_directory(path):
    if path.is_symlink() or path.resolve() != path:
        raise ValueError("Redirected directory")
    path.mkdir(parents=True, exist_ok=True, mode=0o700)
    info = path.stat()
    if path.resolve() != path or info.st_uid != os.getuid() or info.st_mode & 0o022:
        raise ValueError("Unsafe installation directory")


@contextmanager
def installation(home):
    private_directory(home)
    root = home / "runners"
    private_directory(root)
    lock = os.open(root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        previous = os.umask(0o077)
        try:
            yield root
        finally:
            os.umask(previous)
    finally:
        os.close(lock)


def download(home, release, architecture):
    version = release["tag_name"]
    if not re.fullmatch(r"v[0-9]+\.[0-9]+\.[0-9]+", version):
        raise ValueError("Expected a stable release")
    name = f"actions-runner-linux-{architecture}-{version[1:]}.tar.gz"
    (asset,) = [item for item in release["assets"] if item["name"] == name]
    digest = asset.get("digest")
    url = f"https://github.com/actions/runner/releases/download/{version}/{name}"
    size = positive(asset["size"])
    if (
        size > MAX_ARCHIVE
        or asset["browser_download_url"] != url
        or not re.fullmatch("sha256:[a-f0-9]{64}", digest or "")
    ):
        raise ValueError("Missing or invalid release metadata")
    cache = home / "tools" / name
    private_directory(cache.parent)

    def verify(file):
        if not stat.S_ISREG(file.lstat().st_mode) or file.stat().st_size != size:
            raise ValueError("Invalid runner cache")
        with file.open("rb") as stream:
            if "sha256:" + hashlib.file_digest(stream, "sha256").hexdigest() != digest:
                raise ValueError("Runner archive digest mismatch")

    if cache.exists() or cache.is_symlink():
        verify(cache)
    else:
        with tempfile.TemporaryDirectory(dir=cache.parent) as folder:
            staged = Path(folder) / name
            with urllib.request.urlopen(url, timeout=60) as response, staged.open("xb") as output:
                destination = urlsplit(response.geturl())
                if destination.scheme != "https" or destination.netloc not in {
                    "github.com",
                    "release-assets.githubusercontent.com",
                    "objects.githubusercontent.com",
                }:
                    raise ValueError("Unexpected download destination")
                remaining = size
                while block := response.read(min(1024 * 1024, remaining + 1)):
                    remaining -= len(block)
                    if remaining < 0:
                        raise ValueError("Oversized download")
                    output.write(block)
            verify(staged)
            staged.replace(cache)
    return cache, digest


def scripts(directory):
    for name in ("config.sh", "run.sh", "bin/Runner.Listener"):
        file = directory / name
        if not file.exists():
            raise ValueError("Incomplete worker")
        if (
            not stat.S_ISREG(file.lstat().st_mode)
            or not os.access(file, os.X_OK)
            or file.resolve().parent != file.parent
        ):
            raise ValueError("Runner is incomplete or redirected")


def unpack(cache, directory, digest):
    with os.fdopen(os.open(cache, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), "rb") as source:
        if (
            not stat.S_ISREG(os.fstat(source.fileno()).st_mode)
            or "sha256:" + hashlib.file_digest(source, "sha256").hexdigest() != digest
        ):
            raise ValueError("Runner archive changed")
        source.seek(0)
        extract(source, directory)


def extract(source, directory):
    with tarfile.open(fileobj=source, mode="r:gz") as archive:
        expanded = 0
        seen = set()

        def checked(member, destination):
            nonlocal expanded
            key = Path(member.name)
            if (
                key in seen
                or len(seen) >= 100000
                or not (member.isdir() or member.isreg() or member.issym())
                or (Path(destination) / key.parent).resolve() != Path(destination) / key.parent
            ):
                raise ValueError("Unexpected runner archive entry")
            seen.add(key)
            expanded += member.size
            if expanded > 2 * 1024**3 or Path(member.name).is_absolute() or ".." in Path(member.name).parts:
                raise ValueError("Unsafe runner archive")
            return tarfile.data_filter(member, destination)

        archive.extractall(directory, filter=checked)
    scripts(directory)


def compare(expected, actual):
    """Allow only untouched, unregistered installations of this release."""
    private_directory(actual)
    if set(os.listdir(expected)) != set(os.listdir(actual)):
        raise ValueError("Worker contents differ from release")
    for source in expected.iterdir():
        target = actual / source.name
        info = target.lstat()
        if source.is_symlink():
            if not target.is_symlink() or os.readlink(source) != os.readlink(target):
                raise ValueError("Unexpected worker link")
            continue
        if source.is_dir():
            compare(source, target)
            continue
        if (
            info.st_mode != source.stat().st_mode
            or info.st_uid != os.getuid()
            or info.st_nlink != 1
            or info.st_size != source.stat().st_size
        ):
            raise ValueError("Unsafe worker file")
        with source.open("rb") as left, target.open("rb") as right:
            if hashlib.file_digest(left, "sha256").digest() != hashlib.file_digest(right, "sha256").digest():
                raise ValueError("Worker file differs from release")


def stage(cache, digest, folder, workers):
    staged = {}
    for worker in workers:
        if worker.is_symlink():
            raise ValueError("Redirected worker")
        candidate = folder / worker.name
        unpack(cache, candidate, digest)
        if worker.exists():
            private_directory(worker)
        if worker.exists() and any(worker.iterdir()):
            compare(candidate, worker)
        else:
            staged[worker] = candidate
    return staged
