#!/usr/bin/env python3
"""Activate or roll back the Context Mode evidence plugin in an existing OpenCode profile."""

import argparse
import hashlib
import json
import os
import stat
import tempfile
from pathlib import Path


class ProfileParser(argparse.ArgumentParser):
    def error(self, message):
        super().error("Supply an action and exactly one profile, prefix and plugin")


def controlled(path, *, directory=False):
    info = path.lstat()
    expected = stat.S_ISDIR if directory else stat.S_ISREG
    return expected(info.st_mode) and info.st_uid == os.getuid() and not info.st_mode & 0o022


def matches(path, contents):
    info = path.lstat()
    return controlled(path) and info.st_nlink == 1 and info.st_size == len(contents) and path.read_bytes() == contents


def write_once(path, contents):
    """Publish a complete private file without replacing an existing declaration."""
    with tempfile.NamedTemporaryFile(dir=path.parent) as candidate:
        candidate.write(contents)
        candidate.flush()
        try:
            os.link(candidate.name, path)
        except FileExistsError:
            if not matches(path, contents):
                raise ValueError("Conflicting managed file") from None


def main():
    parser = ProfileParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("action", choices=("activate", "rollback"))
    parser.add_argument("--profile", action="append", required=True)
    parser.add_argument("--prefix", action="append", required=True)
    parser.add_argument("--plugin", action="append", required=True)
    args = parser.parse_args()
    for key in ("profile", "prefix", "plugin"):
        values = getattr(args, key)
        if len(values) != 1 or not values[0].strip():
            parser.error("invalid path selector")
        setattr(args, key, Path(values[0]))

    try:
        profile = args.profile.resolve(strict=True)
        prefix = args.prefix.resolve(strict=True)
        plugin = args.plugin.resolve(strict=args.action == "activate")
        plugins = profile / "plugins"
        if not all(controlled(folder, directory=True) for folder in (profile, plugins, prefix)):
            raise ValueError("Expected owner-controlled directories")
        if not plugin.is_relative_to(prefix) or plugin == prefix:
            raise ValueError("Plugin outside managed prefix")
        if args.action == "activate":
            if not controlled(plugin):
                raise ValueError("Unsafe plugin")
            for folder in plugin.parents:
                if folder == prefix:
                    break
                if not controlled(folder, directory=True):
                    raise ValueError("Unsafe staged directory")

        source = Path(__file__).resolve().parents[1] / "control-plane" / "context-opencode.mjs"
        adapter = source.read_bytes()
        bridge = (
            'import { contextEvidenceHooks } from "./context-opencode.mjs";\n'
            f"import {{ server }} from {json.dumps(plugin.as_uri())};\n"
            'export default {id:"emdash-context-evidence", async server(input, options) {\n'
            "  return contextEvidenceHooks(await server(input, options));\n"
            "}};\n"
        ).encode()
        digest = hashlib.sha256(adapter + b"\0" + bridge).hexdigest()
        bundle = prefix / f"opencode-evidence-{digest}"
        target = plugins / "emdash-context-evidence.js"
        declaration = f"export {{ default }} from {json.dumps((bundle / 'profile.mjs').as_uri())};\n".encode()

        registered = target.exists() or target.is_symlink()
        if registered and not matches(target, declaration):
            raise ValueError("Conflicting declaration")
        if args.action == "activate":
            bundle.mkdir(mode=0o700, exist_ok=True)
            if (
                bundle.is_symlink()
                or not bundle.is_dir()
                or bundle.stat().st_uid != os.getuid()
                or bundle.stat().st_mode & 0o077
            ):
                raise ValueError("The managed adapter bundle must be private")
            write_once(bundle / "context-opencode.mjs", adapter)
            write_once(bundle / "profile.mjs", bridge)
            write_once(target, declaration)
        elif registered:
            target.unlink()
        print(target)
    except (OSError, ValueError, RuntimeError):
        parser.exit(1, "Context profile operation failed. Check permissions, paths and managed files.\n")


if __name__ == "__main__":
    main()
