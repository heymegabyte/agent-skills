#!/usr/bin/env python3
"""Activate or roll back the Context Mode evidence plugin in an existing OpenCode profile."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import tempfile


def write_once(path, contents):
    """Publish a complete private file without replacing an existing declaration."""
    with tempfile.NamedTemporaryFile(dir=path.parent) as candidate:
        candidate.write(contents)
        candidate.flush()
        try:
            os.link(candidate.name, path)
        except FileExistsError:
            if (path.is_symlink() or not path.is_file() or path.stat().st_uid != os.getuid()
                    or path.stat().st_mode & 0o022 or path.read_bytes() != contents):
                raise ValueError(f"Conflicting managed file: {path}") from None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("activate", "rollback"))
    parser.add_argument("--profile", type=Path, required=True)
    parser.add_argument("--prefix", type=Path, required=True)
    parser.add_argument("--plugin", type=Path, required=True)
    args = parser.parse_args()

    try:
        profile = args.profile.resolve(strict=True)
        prefix = args.prefix.resolve(strict=True)
        plugin = args.plugin.resolve(strict=True)
        if not prefix.is_dir() or prefix.stat().st_uid != os.getuid() or prefix.stat().st_mode & 0o022:
            raise ValueError("Use an owner-controlled context tool prefix")
        if not plugin.is_file() or not plugin.is_relative_to(prefix):
            raise ValueError("The staged plugin must be a file under the managed tool prefix")
        plugins = profile / "plugins"
        if not plugins.is_dir() or plugins.is_symlink() or plugins.stat().st_uid != os.getuid() or plugins.stat().st_mode & 0o022:
            raise ValueError("Use an existing owner-controlled OpenCode plugins directory")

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

        if args.action == "activate":
            bundle.mkdir(mode=0o700, exist_ok=True)
            if (bundle.is_symlink() or not bundle.is_dir() or bundle.stat().st_uid != os.getuid()
                    or bundle.stat().st_mode & 0o077):
                raise ValueError("The managed adapter bundle must be private")
            write_once(bundle / "context-opencode.mjs", adapter)
            write_once(bundle / "profile.mjs", bridge)
            write_once(target, declaration)
        elif target.exists() or target.is_symlink():
            if target.is_symlink() or not target.is_file() or target.read_bytes() != declaration:
                raise ValueError(f"Refusing to remove a different declaration: {target}")
            target.unlink()
        print(target)
    except (OSError, ValueError) as error:
        parser.exit(1, f"{error}\n")


if __name__ == "__main__":
    main()
