#!/usr/bin/env python3
"""Preview missing routing fields or add them with --apply. Requires PyYAML."""

import argparse
import json
import os
import stat
import sys
from pathlib import Path
from tempfile import NamedTemporaryFile

SOURCE_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SOURCE_ROOT / "bin/lib"))
from pack_contract import pack_members  # noqa: E402
from skill_metadata import decode_header, parse_skill, reject, yaml  # noqa: E402

# Path constraints are optional. The router defaults to [] at read time.
# Native Claude rules also use "paths", so preserve absence in the file.
DEFAULTS = {"priority": 3, "triggers": [], "paths": []}


def read_fields(relative: Path, text: str) -> tuple[dict, int]:
    """Read the same leading YAML document used by the router and release checks."""
    if text.startswith("\ufeff"):
        raise ValueError("remove the UTF-8 byte order mark before auditing")
    lines = text.splitlines(keepends=True)
    if relative.name == "SKILL.md" and relative.parent != Path("rules"):
        fields, _ = parse_skill(relative, text, reject)
    elif not lines or lines[0].rstrip() != "---":
        return {}, 0
    else:
        for end, line in enumerate(lines[1:], 1):
            if line.rstrip() == "---":
                fields = decode_header(relative, [row.rstrip("\r\n") for row in lines[1:end]])
                break
        else:
            raise ValueError("missing closing frontmatter delimiter")
    return fields, len(lines[0])


def membership(root: Path) -> dict[str, set[str]]:
    """Load the target catalog with the same parser used by validate-packs.mjs."""
    if not any((root / "_packs").glob("*.yml")):
        return {}
    # The shared parser resolves paths relative to the command's working directory.
    previous = Path.cwd()
    try:
        os.chdir(root)
        return pack_members()
    finally:
        os.chdir(previous)


def render(root: Path, relative: Path, original: bytes, packs: dict[str, set[str]]) -> bytes:
    text = original.decode("utf-8")
    fields, insertion = read_fields(relative, text)
    missing = [name for name in DEFAULTS if name not in fields]
    # A pack is optional. Only a unique owner in this target justifies a claim.
    member = relative.with_suffix("").as_posix() if relative.parent == Path("rules") else relative.parent.name
    owners = [name for name, members in packs.items() if member in members]
    if "pack" not in fields and len(owners) == 1:
        missing.append("pack")
    if not missing:
        return original

    # A matching entry shipped with this script carries the canonical defaults
    # for other installations. Keep the target's own values authoritative.
    source = SOURCE_ROOT / relative
    defaults = DEFAULTS
    if root != SOURCE_ROOT and source.is_file():
        canonical, _ = read_fields(relative, source.read_text(encoding="utf-8"))
        defaults = {**DEFAULTS, **canonical}
    additions = {key: owners[0] if key == "pack" else defaults[key] for key in missing}
    if "paths" in additions and not additions["paths"]:
        del additions["paths"]
    if not additions:
        return original
    if not insertion:
        additions = {"name": relative.stem, **additions}
    newline = "\r\n" if text.partition("\n")[0].endswith("\r") else "\n"
    block = "".join(f"{key}: {json.dumps(value, ensure_ascii=False)}{newline}" for key, value in additions.items())
    if insertion:
        result = text[:insertion] + block + text[insertion:]
    else:
        result = f"---{newline}{block}---{newline}{newline}{text}"
    updated, _ = read_fields(relative, result)
    if any(updated.get(key) != value for key, value in additions.items()):
        raise ValueError("routing fields did not round-trip")
    return result.encode("utf-8")


def discover(root: Path):
    for folder in sorted(root.iterdir()):
        if folder.name == "rules":
            if folder.is_symlink():
                raise ValueError("linked rules directory")
            for path in sorted(folder.iterdir()):
                if path.suffix == ".md":
                    yield path
        elif folder.is_dir():
            path = folder / "SKILL.md"
            if path.is_symlink() or path.is_file():
                if folder.is_symlink():
                    raise ValueError(f"linked skill directory {folder.name}")
                yield path


def apply_change(path: Path, original: bytes, revised: bytes):
    """Replace a single unchanged file without truncating it on write failure."""
    staged = NamedTemporaryFile(dir=path.parent, delete=False)
    temp = Path(staged.name)
    try:
        with staged:
            staged.write(revised)
        mode = path.lstat().st_mode
        if not stat.S_ISREG(mode) or path.read_bytes() != original:
            raise ValueError(f"{path} changed during the audit")
        temp.chmod(stat.S_IMODE(mode))
        os.replace(temp, path)
    finally:
        temp.unlink(missing_ok=True)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--root", type=Path, default=os.environ.get("AGENT_SKILLS_ROOT", SOURCE_ROOT))
    actions = parser.add_mutually_exclusive_group()
    actions.add_argument("--apply", action="store_true", help="write missing fields after validating all targets")
    actions.add_argument("--check", action="store_true", help="exit 1 when additions are pending")
    args = parser.parse_args()
    try:
        root = args.root.expanduser().resolve(strict=True)
        packs = membership(root)
        changes = []
        scanned = 0
        for path in discover(root):
            scanned += 1
            relative = path.relative_to(root)
            if not stat.S_ISREG(path.lstat().st_mode):
                raise ValueError(f"{relative} must be a regular file")
            original = path.read_bytes()
            try:
                revised = render(root, relative, original, packs)
            except (yaml.YAMLError, ValueError, OverflowError, RecursionError) as error:
                raise ValueError(f"{relative}: {error}") from error
            if revised != original:
                changes.append((path, original, revised))
        if not scanned:
            raise ValueError(f"no skill or rule files under {root}")
        for path, original, revised in changes:
            if args.apply:
                apply_change(path, original, revised)
            print(path.relative_to(root))
    except (OSError, ValueError) as error:
        parser.error(str(error))
    action = "updated" if args.apply else "pending"
    print(f"frontmatter audit: {len(changes)} {action}, {scanned - len(changes)} unchanged")
    return int(args.check and bool(changes))


if __name__ == "__main__":
    sys.exit(main())
