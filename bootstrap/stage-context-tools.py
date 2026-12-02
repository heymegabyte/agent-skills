#!/usr/bin/env python3
"""Stage checksum-pinned local context tool archives without changing harness profiles."""

import argparse
import hashlib
import json
import os
import platform
import shutil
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


def stage(archive, expected_digest, destination, *, omit_claude_generic_hooks=False, rtk_owns_bash=False):
    with archive.open("rb") as source:
        digest = hashlib.sha256()
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
        if digest.hexdigest() != expected_digest:
            raise ValueError(f"Checksum mismatch: {archive.name}")
        source.seek(0)
        destination.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        if destination.parent.is_symlink() or destination.parent.stat().st_mode & 0o022:
            raise ValueError("Install prefix must be a directory without group or world write access")
        with tempfile.TemporaryDirectory(prefix=".context-stage-", dir=destination.parent) as staging:
            payload = Path(staging) / "payload"
            payload.mkdir(mode=0o700)
            with tarfile.open(fileobj=source, mode="r:gz") as tar:
                for member in tar:
                    path = PurePosixPath(member.name)
                    if path.is_absolute() or ".." in path.parts:
                        raise ValueError(f"Unsafe archive member: {member.name}")
                    if omit_claude_generic_hooks and path == PurePosixPath("hooks/hooks.json"):
                        continue
                    target = payload.joinpath(*path.parts)
                    if member.isdir():
                        target.mkdir(parents=True, exist_ok=True)
                    elif member.isfile():
                        target.parent.mkdir(parents=True, exist_ok=True)
                        with tar.extractfile(member) as data, target.open("xb") as output:
                            if rtk_owns_bash and path == PurePosixPath("hooks/claude-code.json"):
                                manifest = json.load(data)
                                hooks = manifest["hooks"]["PostToolUse"]
                                if len(hooks) != 1 or not hooks[0]["matcher"].startswith("^(Bash|"):
                                    raise ValueError("Unexpected Claude PostToolUse matcher")
                                hooks[0]["matcher"] = hooks[0]["matcher"].replace("^(Bash|", "^(", 1)
                                output.write((json.dumps(manifest, indent=2) + "\n").encode())
                            else:
                                shutil.copyfileobj(data, output)
                        target.chmod(0o700 if member.mode & 0o111 else 0o600)
                    else:
                        raise ValueError(f"Unsupported archive member: {member.name}")
            if destination.exists() or destination.is_symlink():
                if destination.is_symlink() or not destination.is_dir():
                    raise ValueError(f"Invalid installed destination: {destination}")
                for file in payload.rglob("*"):
                    installed = destination / file.relative_to(payload)
                    if installed.is_symlink() or (file.is_dir() and not installed.is_dir()):
                        raise ValueError(f"Installed path drift: {installed}")
                    if file.is_file() and (not installed.is_file() or file.read_bytes() != installed.read_bytes()
                                           or (file.stat().st_mode & 0o777) != (installed.stat().st_mode & 0o777)):
                        raise ValueError(f"Installed file drift: {installed}")
                if {p.relative_to(payload) for p in payload.rglob("*")} != {
                    p.relative_to(destination) for p in destination.rglob("*")
                }:
                    raise ValueError(f"Unexpected installed paths: {destination}")
            else:
                os.rename(payload, destination)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archives", type=Path, required=True)
    parser.add_argument("--prefix", type=Path, required=True)
    parser.add_argument("--claude-plugin", action="store_true",
                        help="Also stage a Claude-specific Context Mode plugin directory")
    parser.add_argument("--claude-rtk-plugin", action="store_true",
                        help="Stage the Claude plugin with successful Bash output owned by RTK")
    args = parser.parse_args()
    target = CBM_ARTIFACTS.get((platform.system(), platform.machine()))
    if target is None:
        parser.error("No Codebase Memory pin for this platform")
    abi, cbm_digest = target
    for name, archive, version, digest in (
        ("codebase-memory", f"codebase-memory-mcp-{abi}.tar.gz", CBM_VERSION, cbm_digest),
        ("context-mode", "context-mode.tar.gz", CONTEXT_VERSION, CONTEXT_SHA256),
    ):
        destination = args.prefix / f"{name}-{version}-{digest[:16]}"
        try:
            stage(args.archives / archive, digest, destination)
        except (OSError, ValueError, tarfile.TarError) as error:
            parser.exit(1, f"{name}: {error}\n")
        print(destination.absolute())
    for enabled, variant, rtk_owns_bash in (
        (args.claude_plugin, "claude-context-mode", False),
        (args.claude_rtk_plugin, "claude-rtk-context-mode", True),
    ):
        if not enabled:
            continue
        destination = args.prefix / f"{variant}-{CONTEXT_VERSION}-{CONTEXT_SHA256[:16]}"
        try:
            stage(args.archives / "context-mode.tar.gz", CONTEXT_SHA256, destination,
                  omit_claude_generic_hooks=True, rtk_owns_bash=rtk_owns_bash)
        except (OSError, ValueError, tarfile.TarError) as error:
            parser.exit(1, f"{variant}: {error}\n")
        print(destination.absolute())


if __name__ == "__main__":
    main()
