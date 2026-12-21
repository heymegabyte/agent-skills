#!/usr/bin/env python3
"""Stage checksum-pinned local context tool archives without changing harness profiles."""

import argparse
import hashlib
import json
import os
import platform
import shutil
import stat
import tarfile
import tempfile
from pathlib import Path, PurePosixPath

CBM_VERSION = "0.12.1"
CONTEXT_VERSION = "2.2.4"
CBM_ARTIFACTS = {
    ("Darwin", "arm64"): ("darwin-arm64", "9bfcbe38414b47969a3e1d1c1999f5357409387c86fa3d24221b5458267660d2"),
    ("Darwin", "x86_64"): ("darwin-amd64", "ca6e64397a8ae80cec898a8205a6aa16750ac798acc05a0c3ed983837944a581"),
    ("Linux", "aarch64"): ("linux-arm64-portable", "ed0f1f548cd79b121c401c2e9f7841c189a001af26d3768368088c24f6a53533"),
    ("Linux", "x86_64"): ("linux-amd64-portable", "8c3d0341064301e78ecc84cf7348d4e2c6562a0f57448243ea560aaa34de36c1"),
}
CONTEXT_SHA256 = "4f77b4f6b398db605ef9dbca3257a225ea336c079f2e04e7f671fbe363696609"


POST_TOOL_MATCHER = (
    "^(Bash|PowerShell|Read|Grep|WebFetch|Write|Edit|NotebookEdit|"
    "mcp__plugin_context-mode_context-mode__ctx_.*|mcp__.*)$"
)
CHUNK = 1024 * 1024
# All pinned compressed release assets are smaller than 51 MB.
MAX_ARCHIVE = 64 * CHUNK


def snapshot(archive, expected_digest, output):
    fd = os.open(archive, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, "rb") as source:
        info = os.fstat(fd)
        if not stat.S_ISREG(info.st_mode):
            raise ValueError("Expected a regular archive")
        if info.st_size > MAX_ARCHIVE:
            raise ValueError("Archive exceeds size limit")
        digest = hashlib.sha256()
        for chunk in iter(lambda: source.read(CHUNK), b""):
            if output.tell() + len(chunk) > MAX_ARCHIVE:
                raise ValueError("Archive exceeds size limit")
            digest.update(chunk)
            output.write(chunk)
    if digest.hexdigest() != expected_digest:
        raise ValueError(f"Checksum mismatch: {archive.name}")
    output.seek(0)


def project_hooks(data):
    manifest = json.load(data)
    try:
        hooks = manifest["hooks"]["PostToolUse"]
        if not isinstance(hooks, list) or len(hooks) != 1 or hooks[0]["matcher"] != POST_TOOL_MATCHER:
            raise ValueError("Unexpected Claude PostToolUse matcher")
    except (KeyError, TypeError) as error:
        raise ValueError("Invalid Claude hook manifest") from error
    hooks[0]["matcher"] = POST_TOOL_MATCHER.replace("^(Bash|", "^(", 1)
    return (json.dumps(manifest, indent=2) + "\n").encode()


def extract(source, payload, omit_claude_generic_hooks, rtk_owns_bash):
    projected = False
    with tarfile.open(fileobj=source, mode="r:gz") as tar:
        for member in tar:
            path = PurePosixPath(member.name)
            if path.is_absolute() or ".." in path.parts:
                raise ValueError(f"Unsafe archive member: {member.name}")
            target = payload.joinpath(*path.parts)
            if member.isdir():
                target.mkdir(parents=True, exist_ok=True)
                continue
            if not member.isfile():
                raise ValueError(f"Unsupported archive member: {member.name}")
            if omit_claude_generic_hooks and path == PurePosixPath("hooks/hooks.json"):
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            with tar.extractfile(member) as data, target.open("xb") as output:
                if rtk_owns_bash and path == PurePosixPath("hooks/claude-code.json"):
                    output.write(project_hooks(data))
                    projected = True
                else:
                    shutil.copyfileobj(data, output)
            target.chmod(0o700 if member.mode & 0o111 else 0o600)
    if rtk_owns_bash and not projected:
        raise ValueError("Missing Claude hook manifest")
    for parent in payload.rglob("*"):
        if parent.is_dir():
            parent.chmod(0o700)


def check_directory(path, *, private=False):
    info = path.lstat()
    mode = stat.S_IMODE(info.st_mode)
    # Earlier releases created nested directories with the caller's umask.
    allowed = mode == 0o700 if private else (mode & ~0o055) == 0o700
    if not stat.S_ISDIR(info.st_mode) or info.st_uid != os.geteuid() or not allowed:
        raise ValueError(f"Unsafe installation directory: {path}")


def verify_tree(payload, destination, *, private=True):
    check_directory(destination, private=private)
    if set(os.listdir(payload)) != set(os.listdir(destination)):
        raise ValueError(f"Unexpected installed paths: {destination}")
    for file in payload.iterdir():
        installed = destination / file.name
        if file.is_dir():
            verify_tree(file, installed, private=False)
            continue
        info = installed.lstat()
        expected = file.stat()
        if (
            not stat.S_ISREG(info.st_mode)
            or info.st_uid != os.geteuid()
            or info.st_nlink != 1
            or info.st_size != expected.st_size
            or stat.S_IMODE(info.st_mode) != stat.S_IMODE(expected.st_mode)
        ):
            raise ValueError(f"Installed file drift: {installed}")
        with file.open("rb") as source, installed.open("rb") as existing:
            for chunk in iter(lambda: source.read(CHUNK), b""):
                if existing.read(len(chunk)) != chunk:
                    raise ValueError(f"Installed file drift: {installed}")


def stage(archive, expected_digest, destination, *, omit_claude_generic_hooks=False, rtk_owns_bash=False):
    destination.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    check_directory(destination.parent)
    with tempfile.TemporaryDirectory(prefix=".context-stage-", dir=destination.parent) as staging:
        payload = Path(staging) / "payload"
        payload.mkdir(mode=0o700)
        with tempfile.TemporaryFile(dir=staging) as verified:
            snapshot(archive, expected_digest, verified)
            extract(verified, payload, omit_claude_generic_hooks, rtk_owns_bash)
        try:
            destination.lstat()
        except FileNotFoundError:
            os.rename(payload, destination)
        else:
            verify_tree(payload, destination)


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--archives", type=Path, required=True)
    parser.add_argument("--prefix", type=Path, required=True)
    parser.add_argument(
        "--claude-plugin", action="store_true", help="Also stage a Claude-specific Context Mode plugin directory"
    )
    parser.add_argument(
        "--claude-rtk-plugin",
        action="store_true",
        help="Stage the Claude plugin with successful Bash output owned by RTK",
    )
    args = parser.parse_args()
    target = CBM_ARTIFACTS.get((platform.system(), platform.machine()))
    if target is None:
        parser.error("No Codebase Memory pin for this platform")
    abi, cbm_digest = target
    ready = []
    for name, archive, version, digest in (
        ("codebase-memory", f"codebase-memory-mcp-{abi}.tar.gz", CBM_VERSION, cbm_digest),
        ("context-mode", "context-mode.tar.gz", CONTEXT_VERSION, CONTEXT_SHA256),
    ):
        destination = args.prefix / f"{name}-{version}-{digest[:16]}"
        try:
            stage(args.archives / archive, digest, destination)
        except (EOFError, OSError, ValueError, tarfile.TarError) as error:
            parser.exit(1, f"{name}: {error}\n")
        ready.append(destination.absolute())
    for enabled, variant, rtk_owns_bash in (
        (args.claude_plugin, "claude-context-mode", False),
        (args.claude_rtk_plugin, "claude-rtk-context-mode", True),
    ):
        if not enabled:
            continue
        destination = args.prefix / f"{variant}-{CONTEXT_VERSION}-{CONTEXT_SHA256[:16]}"
        try:
            stage(
                args.archives / "context-mode.tar.gz",
                CONTEXT_SHA256,
                destination,
                omit_claude_generic_hooks=True,
                rtk_owns_bash=rtk_owns_bash,
            )
        except (EOFError, OSError, ValueError, tarfile.TarError) as error:
            parser.exit(1, f"{variant}: {error}\n")
        ready.append(destination.absolute())
    print(*ready, sep="\n")


if __name__ == "__main__":
    main()
