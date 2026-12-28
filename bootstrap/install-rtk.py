#!/usr/bin/env python3
"""Install a verified, versioned rtk-oss binary without editing harness settings."""

import argparse
import errno
import fcntl
import gzip
import hashlib
import io
import os
import platform
import re
import stat
import subprocess
import tarfile
import tempfile
import urllib.error
import urllib.request
import uuid
import zlib
from contextlib import contextmanager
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


CANDIDATE = (
    "1.3.0",
    "b3693b49c56ce2bf8d6529600a8a586345a6f226",
    {
        ("Darwin", "arm64"): (
            "aarch64-apple-darwin",
            "a6c8188d84e0f412418748febb2fe9ae819bf79974d7822384b072a7f9de10fc",
        ),
        ("Darwin", "x86_64"): (
            "x86_64-apple-darwin",
            "ba587b28643cdb883985b9546a8c919ca115f443c18d423549276f3211ae9fcb",
        ),
        ("Linux", "aarch64"): (
            "aarch64-unknown-linux-musl",
            "432098dc93120f5645c6e69c7b2b5bbd50f754fd0139fcac4faa35dcdd71b68e",
        ),
        ("Linux", "x86_64"): (
            "x86_64-unknown-linux-musl",
            "e24a74d05cc66fe7e4eaa31421198314bbb68ad434570141808c58ee2bf4035a",
        ),
    },
)


MAX_ARCHIVE = 32 * 1024 * 1024
MAX_EXPANDED = 64 * 1024 * 1024
MAX_BINARY = 48 * 1024 * 1024


def verify_archive(path, digest):
    """Return exactly the bytes that passed the pinned checksum."""
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, "rb") as archive:
        if not stat.S_ISREG(os.fstat(fd).st_mode):
            raise ValueError("Expected a regular RTK archive")
        data = archive.read(MAX_ARCHIVE + 1)
    if len(data) > MAX_ARCHIVE:
        raise ValueError("RTK archive exceeds size limit")
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f"RTK archive checksum mismatch at {path}")
    return data


def verified_binary(path, digest):
    data = verify_archive(path, digest)
    try:
        with gzip.GzipFile(fileobj=io.BytesIO(data)) as compressed:
            expanded = compressed.read(MAX_EXPANDED + 1)
    except (EOFError, gzip.BadGzipFile, zlib.error) as error:
        raise ValueError("Invalid compressed RTK release") from error
    if len(expanded) > MAX_EXPANDED:
        raise ValueError("Expanded RTK release exceeds size limit")
    with tarfile.open(fileobj=io.BytesIO(expanded), mode="r:") as bundle:
        members = [entry for entry in bundle if entry.name == "rtk"]
        if len(members) != 1:
            raise ValueError("Expected exactly one RTK executable")
        member = members[0]
        if not member.isfile() or member.issparse() or not 0 < member.size <= MAX_BINARY:
            raise ValueError("Invalid RTK executable member")
        with bundle.extractfile(member) as source:
            payload = source.read(member.size + 1)
        if len(payload) != member.size:
            raise ValueError("Incomplete RTK executable member")
        return payload


def matches_payload(path, expected):
    fd = os.open(path, os.O_RDONLY | os.O_NONBLOCK | os.O_NOFOLLOW)
    with os.fdopen(fd, "rb") as source:
        info = os.fstat(fd)
        if not stat.S_ISREG(info.st_mode) or info.st_size != len(expected):
            return False
        if source.read(len(expected) + 1) != expected:
            return False
        after = path.lstat()
        return (
            os.path.samestat(info, after)
            and info.st_mtime_ns == after.st_mtime_ns
            and info.st_ctime_ns == after.st_ctime_ns
            and after.st_size == len(expected)
        )


def download(response, output):
    remaining = MAX_ARCHIVE
    while chunk := response.read(min(65536, remaining + 1)):
        remaining -= len(chunk)
        if remaining < 0:
            raise ValueError("RTK download exceeds size limit")
        output.write(chunk)


def archive_for(cache, name, digest, offline, *, version=None):
    version = version or VERSION
    archive = cache / name
    if os.path.lexists(archive) or offline:
        verify_archive(archive, digest)
        return archive
    cache.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=cache) as work:
        candidate = Path(work) / name
        url = f"https://github.com/rtk-ai/rtk/releases/download/v{version}/{name}"
        try:
            response = urllib.request.urlopen(url, timeout=30)
        except urllib.error.HTTPError as error:
            if error.code != 618:
                raise
            error.close()
            response = urllib.request.urlopen(f"{url}?rtk_retry={uuid.uuid4().hex}", timeout=30)
        with response, candidate.open("wb") as output:
            download(response, output)
        verify_archive(candidate, digest)
        try:
            os.link(candidate, archive)
        except FileExistsError:
            verify_archive(archive, digest)
    return archive


@contextmanager
def activation_lock(binary_dir):
    if binary_dir.is_symlink():
        raise ValueError("Refusing redirected RTK binary directory")
    lock = binary_dir / ".emdash-rtk.lock"
    descriptor = os.open(lock, os.O_WRONLY | os.O_CREAT | os.O_NOFOLLOW | os.O_NONBLOCK, 0o600)
    try:
        info = os.fstat(descriptor)
        if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_nlink != 1 or info.st_mode & 0o077:
            raise ValueError("Invalid RTK activation lock")
        try:
            fcntl.flock(descriptor, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as error:
            if error.errno not in (errno.EACCES, errno.EAGAIN):
                raise
            raise ValueError("RTK activation lock is busy. Retry after the other setup finishes.") from error
        if not os.path.samestat(info, lock.lstat()):
            raise ValueError("RTK activation lock changed")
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


def install(prefix, cache, offline, *, stage_only=False, replace_managed_from=None, release=None):
    release_version, source_revision, artifacts = release or (VERSION, SOURCE_REVISION, ARTIFACTS)
    artifact = artifacts.get((platform.system(), platform.machine()))
    if artifact is None:
        raise ValueError("No pinned RTK artifact for this platform and architecture")
    target, digest = artifact
    name = f"rtk-oss-{target}.tar.gz"
    binary_dir = prefix / "bin"
    active = binary_dir / "rtk"
    version_dir = prefix / "share" / "emdash-rtk" / f"{release_version}-{digest}"
    binary = version_dir / "rtk"
    managed_link = os.path.relpath(binary, binary_dir)
    previous = None
    if replace_managed_from is not None:
        if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+-[0-9a-f]{64}", replace_managed_from):
            raise ValueError("Expected previous pin in VERSION-SHA256 format")
        previous_binary = version_dir.parent / replace_managed_from / "rtk"
        previous = os.path.relpath(previous_binary, binary_dir)
    if not stage_only:
        check_activation(active, managed_link, previous)

    archive = archive_for(cache, name, digest, offline, version=release_version)
    payload = verified_binary(archive, digest)
    for folder in (binary_dir, prefix / "share", version_dir.parent, version_dir):
        if folder.is_symlink():
            raise ValueError(f"Refusing redirected RTK installation directory at {folder}")
    version_dir.mkdir(parents=True, exist_ok=True)
    binary_dir.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=version_dir) as work:
        candidate = Path(work) / "rtk"
        candidate.write_bytes(payload)
        candidate.chmod(0o755)
        version = subprocess.check_output([candidate, "--version"], text=True, timeout=10)
        if version.strip() != f"rtk {release_version}":
            raise ValueError("RTK executable version differs from the pinned release")

        with activation_lock(binary_dir):
            if not stage_only:
                current = check_activation(active, managed_link, previous)
            try:
                info = binary.lstat()
            except FileNotFoundError:
                info = None
            if info and (not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_nlink != 1):
                raise ValueError("Unexpected managed RTK binary owner or file type")
            if (
                not info
                or info.st_size != len(payload)
                or not os.access(binary, os.X_OK)
                or info.st_mode & 0o022
                or not matches_payload(binary, payload)
            ):
                if stage_only and active.is_symlink() and active.resolve() == binary.resolve():
                    raise ValueError("Staging cannot replace the currently activated binary")
                if not matches_payload(candidate, payload):
                    raise ValueError("Staged RTK executable changed after the version probe")
                candidate.replace(binary)
            if not stage_only:
                if current is None:
                    active.symlink_to(managed_link)
                elif current != managed_link:
                    with tempfile.TemporaryDirectory(dir=binary_dir) as links:
                        candidate_link = Path(links) / "rtk"
                        candidate_link.symlink_to(managed_link)
                        candidate_link.replace(active)
    destination = binary if stage_only else active
    print(f"{destination} rtk-oss {release_version} {source_revision} sha256:{digest}")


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
    parser.add_argument("--cache", type=Path)
    parser.add_argument("--offline", action="store_true")
    action = parser.add_mutually_exclusive_group()
    action.add_argument("--remove", action="store_true", help="Deactivate this pin and keep the verified cache")
    action.add_argument("--stage-only", action="store_true", help="Verify and stage the pin without touching bin/rtk")
    action.add_argument(
        "--stage-candidate",
        action="store_true",
        help="Verify and stage the qualified candidate without touching bin/rtk",
    )
    action.add_argument(
        "--activate-candidate",
        action="store_true",
        help="Activate the staged candidate only from the declared managed pin",
    )
    action.add_argument(
        "--rollback-candidate", action="store_true", help="Restore the declared pin only from the managed candidate"
    )
    action.add_argument(
        "--replace-managed-from",
        metavar="VERSION-SHA256",
        help="Atomically activate this pin only from the specified managed pin",
    )
    args = parser.parse_args()
    try:
        if args.remove:
            remove(args.prefix)
        else:
            release = CANDIDATE if args.stage_candidate or args.activate_candidate else None
            previous = args.replace_managed_from
            if args.activate_candidate or args.rollback_candidate:
                prior_version, _, prior_artifacts = (
                    CANDIDATE if args.rollback_candidate else (VERSION, SOURCE_REVISION, ARTIFACTS)
                )
                platform_key = (platform.system(), platform.machine())
                if platform_key not in prior_artifacts:
                    raise ValueError("No prior managed RTK artifact for this platform and architecture")
                previous = f"{prior_version}-{prior_artifacts[platform_key][1]}"
            version = release[0] if release else VERSION
            cache = args.cache or Path.home() / ".cache" / "emdash-rtk" / version
            install(
                args.prefix,
                cache,
                args.offline,
                stage_only=args.stage_only or args.stage_candidate,
                replace_managed_from=previous,
                release=release,
            )
    except (OSError, ValueError, KeyError, RuntimeError, subprocess.SubprocessError, tarfile.TarError) as error:
        parser.exit(1, f"RTK setup failed: {error}\n")


if __name__ == "__main__":
    main()
