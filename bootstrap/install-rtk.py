#!/usr/bin/env python3
"""Install a verified, versioned rtk-oss binary without editing harness settings."""

import argparse
from contextlib import contextmanager
import fcntl
import hashlib
import os
import platform
import re
import shutil
import subprocess
import tarfile
import tempfile
import urllib.error
import urllib.request
import uuid
from pathlib import Path

VERSION = "1.2.1"
SOURCE_REVISION = "d0f0399a5ff8cd1d81325a033f0b2d8864d665f6"
ARTIFACTS = {
    ("Darwin", "arm64"): (
        "aarch64-apple-darwin",
        "5a37e5e8e016b559597024900e7b21cff7a0015aa189ac6ac80d461cbb4be65b",
    ),
    ("Darwin", "x86_64"): (
        "x86_64-apple-darwin",
        "5e39ee8c4613c798f8d62868d4851bacca5aefcc134301052841e458ed71c797",
    ),
    ("Linux", "aarch64"): (
        "aarch64-unknown-linux-musl",
        "b01860ae2d3f44e0f7fc4431a95dd66b29b4bd87ec7f5e60aff13681b05db5dd",
    ),
    ("Linux", "x86_64"): (
        "x86_64-unknown-linux-musl",
        "44aa460c4827d206d11405c652832c9f7082edccfbc3a9f15a69a851e8a9e8b4",
    ),
}


def sha256_stream(source):
    checksum = hashlib.sha256()
    for chunk in iter(lambda: source.read(65536), b""):
        checksum.update(chunk)
    return checksum.hexdigest()


def verify_archive(path, digest):
    with path.open("rb") as archive:
        actual = sha256_stream(archive)
    if actual != digest:
        raise ValueError(f"RTK archive checksum mismatch at {path}")


def archive_for(cache, name, digest, offline):
    archive = cache / name
    if archive.exists() or offline:
        verify_archive(archive, digest)
        return archive
    cache.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=cache) as work:
        candidate = Path(work) / name
        url = f"https://github.com/rtk-ai/rtk/releases/download/v{VERSION}/{name}"
        try:
            response = urllib.request.urlopen(url, timeout=30)
        except urllib.error.HTTPError as error:
            if error.code != 618:
                raise
            error.close()
            response = urllib.request.urlopen(f"{url}?rtk_retry={uuid.uuid4().hex}", timeout=30)
        with response, candidate.open("wb") as output:
            shutil.copyfileobj(response, output)
        verify_archive(candidate, digest)
        candidate.replace(archive)
    return archive


@contextmanager
def activation_lock(binary_dir):
    lock = binary_dir / ".emdash-rtk.lock"
    descriptor = os.open(lock, os.O_WRONLY | os.O_CREAT | os.O_NOFOLLOW | os.O_NONBLOCK, 0o600)
    try:
        fcntl.flock(descriptor, fcntl.LOCK_EX)
        yield
    finally:
        os.close(descriptor)


def active_target(active):
    if not os.path.lexists(active):
        return None
    if not active.is_symlink():
        raise ValueError(f"Existing RTK executable has a different owner at {active}")
    return os.readlink(active)


def check_activation(active, requested, previous):
    current = active_target(active)
    if current == requested:
        return current
    if current != previous:
        raise ValueError(f"Existing RTK activation does not match the expected pin at {active}")
    return current


def install(prefix, cache, offline, *, stage_only=False, replace_managed_from=None):
    artifact = ARTIFACTS.get((platform.system(), platform.machine()))
    if artifact is None:
        raise ValueError("No pinned RTK artifact for this platform and architecture")
    target, digest = artifact
    name = f"rtk-oss-{target}.tar.gz"
    binary_dir = prefix / "bin"
    active = binary_dir / "rtk"
    version_dir = prefix / "share" / "emdash-rtk" / f"{VERSION}-{digest}"
    binary = version_dir / "rtk"
    managed_link = os.path.relpath(binary, binary_dir)
    previous = None
    if replace_managed_from:
        if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+-[0-9a-f]{64}", replace_managed_from):
            raise ValueError("Expected previous pin in VERSION-SHA256 format")
        previous_binary = version_dir.parent / replace_managed_from / "rtk"
        previous = os.path.relpath(previous_binary, binary_dir)
    if not stage_only:
        check_activation(active, managed_link, previous)

    archive = archive_for(cache, name, digest, offline)
    version_dir.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=version_dir) as work:
        candidate = Path(work) / "rtk"
        with tarfile.open(archive, "r:gz") as bundle:
            member = bundle.getmember("rtk")
            if not member.isfile():
                raise ValueError("RTK archive binary is not a regular file")
            with bundle.extractfile(member) as source, candidate.open("wb") as output:
                shutil.copyfileobj(source, output)
        candidate.chmod(0o755)
        version = subprocess.check_output([candidate, "--version"], text=True, timeout=10)
        if version.strip() != f"rtk {VERSION}":
            raise ValueError("RTK executable version differs from the pinned release")
        if (
            binary.is_symlink()
            or not binary.is_file()
            or not os.access(binary, os.X_OK)
            or candidate.read_bytes() != binary.read_bytes()
        ):
            if stage_only and active.is_symlink():
                active_target = Path(os.path.abspath(binary_dir / os.readlink(active)))
                if active_target == Path(os.path.abspath(binary)):
                    raise ValueError("Staging cannot replace the currently activated binary")
            candidate.replace(binary)

    if stage_only:
        print(f"{binary} rtk-oss {VERSION} {SOURCE_REVISION} sha256:{digest}")
        return

    binary_dir.mkdir(parents=True, exist_ok=True)
    with activation_lock(binary_dir):
        current = check_activation(active, managed_link, previous)
        if current is None:
            active.symlink_to(managed_link)
        elif current != managed_link:
            with tempfile.TemporaryDirectory(dir=binary_dir) as work:
                candidate_link = Path(work) / "rtk"
                candidate_link.symlink_to(managed_link)
                candidate_link.replace(active)
    print(f"{active} rtk-oss {VERSION} {SOURCE_REVISION} sha256:{digest}")


def remove(prefix):
    artifact = ARTIFACTS.get((platform.system(), platform.machine()))
    if artifact is None:
        raise ValueError("No pinned RTK artifact for this platform and architecture")
    _, digest = artifact
    active = prefix / "bin" / "rtk"
    binary = prefix / "share" / "emdash-rtk" / f"{VERSION}-{digest}" / "rtk"
    if not active.parent.is_dir():
        return
    with activation_lock(active.parent):
        current = active_target(active)
        if current is not None:
            if current != os.path.relpath(binary, active.parent):
                raise ValueError(f"Existing RTK executable has a different pin at {active}")
            active.unlink()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--prefix", type=Path, default=Path.home() / ".local")
    parser.add_argument("--cache", type=Path, default=Path.home() / ".cache" / "emdash-rtk" / VERSION)
    parser.add_argument("--offline", action="store_true")
    action = parser.add_mutually_exclusive_group()
    action.add_argument("--remove", action="store_true", help="Deactivate this pin and keep the verified cache")
    action.add_argument("--stage-only", action="store_true", help="Verify and stage the pin without touching bin/rtk")
    action.add_argument("--replace-managed-from", metavar="VERSION-SHA256",
                        help="Atomically activate this pin only from the specified managed pin")
    args = parser.parse_args()
    try:
        if args.remove:
            remove(args.prefix)
        else:
            install(args.prefix, args.cache, args.offline, stage_only=args.stage_only,
                    replace_managed_from=args.replace_managed_from)
    except (OSError, ValueError, KeyError, subprocess.SubprocessError, tarfile.TarError) as error:
        parser.exit(1, f"RTK setup failed: {error}\n")


if __name__ == "__main__":
    main()
