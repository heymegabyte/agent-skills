#!/usr/bin/env python3
"""Install a verified, versioned rtk-oss binary without editing harness settings."""

import argparse
import hashlib
import os
import platform
import shutil
import subprocess
import tarfile
import tempfile
import urllib.request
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


def verify_archive(path, digest):
    with path.open("rb") as archive:
        actual = hashlib.file_digest(archive, "sha256").hexdigest()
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
        with urllib.request.urlopen(url, timeout=30) as response, candidate.open("wb") as output:
            shutil.copyfileobj(response, output)
        verify_archive(candidate, digest)
        candidate.replace(archive)
    return archive


def install(prefix, cache, offline, *, stage_only=False):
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
    if not stage_only and os.path.lexists(active) and (not active.is_symlink() or os.readlink(active) != managed_link):
        raise ValueError(f"Existing RTK executable has a different owner or pin at {active}")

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
    try:
        active.symlink_to(managed_link)
    except FileExistsError:
        if not active.is_symlink() or os.readlink(active) != managed_link:
            raise ValueError(f"Existing RTK executable has a different owner or pin at {active}")
    print(f"{active} rtk-oss {VERSION} {SOURCE_REVISION} sha256:{digest}")


def remove(prefix):
    artifact = ARTIFACTS.get((platform.system(), platform.machine()))
    if artifact is None:
        raise ValueError("No pinned RTK artifact for this platform and architecture")
    _, digest = artifact
    active = prefix / "bin" / "rtk"
    binary = prefix / "share" / "emdash-rtk" / f"{VERSION}-{digest}" / "rtk"
    if os.path.lexists(active):
        if not active.is_symlink() or os.readlink(active) != os.path.relpath(binary, active.parent):
            raise ValueError(f"Existing RTK executable has a different owner or pin at {active}")
        active.unlink()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--prefix", type=Path, default=Path.home() / ".local")
    parser.add_argument("--cache", type=Path, default=Path.home() / ".cache" / "emdash-rtk" / VERSION)
    parser.add_argument("--offline", action="store_true")
    action = parser.add_mutually_exclusive_group()
    action.add_argument("--remove", action="store_true", help="Deactivate this pin and keep the verified cache")
    action.add_argument("--stage-only", action="store_true", help="Verify and stage the pin without touching bin/rtk")
    args = parser.parse_args()
    try:
        if args.remove:
            remove(args.prefix)
        else:
            install(args.prefix, args.cache, args.offline, stage_only=args.stage_only)
    except (OSError, ValueError, KeyError, subprocess.SubprocessError, tarfile.TarError) as error:
        parser.exit(1, f"RTK setup failed: {error}\n")


if __name__ == "__main__":
    main()
