#!/usr/bin/env python3
"""Preview Claude agent metadata updates. Use --apply to publish each validated profile."""

import argparse
import json
import os
import re
import stat
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "bin/lib"))
from skill_metadata import SkillLoader, yaml  # noqa: E402

SYNC_FIELDS = (
    "model",
    "permissionMode",
    "maxTurns",
    "effort",
    "skills",
    "memory",
    "color",
    "disallowedTools",
    "background",
    "isolation",
    "initialPrompt",
)
MODES = {"default", "manual", "acceptEdits", "auto", "dontAsk", "plan"}
FRONTMATTER = re.compile(r"\A(\ufeff?---[ \t]*(\r?\n))(.*?)(^---[ \t]*(?:\r?\n|\Z))", re.M | re.S)


def parse(text):
    match = FRONTMATTER.match(text)
    if not match:
        raise ValueError("Missing frontmatter delimiters")
    header = match[3]
    if any(isinstance(token, (yaml.AnchorToken, yaml.AliasToken)) for token in yaml.scan(header, Loader=SkillLoader)):
        raise ValueError("Manual review required for YAML anchors")
    fields = yaml.load(header, Loader=SkillLoader)
    node = yaml.compose(header, Loader=SkillLoader)
    if not isinstance(fields, dict) or node.flow_style or any(key.start_mark.column for key, _ in node.value):
        raise ValueError("Expected a top-level block mapping")
    return match, fields, {key.value: value for key, value in node.value}


def valid(key, value):
    if key == "maxTurns":
        return type(value) is int and 0 < value <= 2**53 - 1
    if key == "background":
        return type(value) is bool
    if key == "permissionMode":
        return isinstance(value, str) and value in MODES
    if key == "skills" or (key == "disallowedTools" and isinstance(value, list)):
        return (
            isinstance(value, list)
            and all(isinstance(s, str) and s.strip() for s in value)
            and len(value) == len(set(value))
            and (key == "skills" or bool(value))
        )
    return isinstance(value, str) and bool(value.strip())


def denials(value):
    tools = value.split(",") if isinstance(value, str) else value
    if not isinstance(tools, list) or not tools or any(not isinstance(item, str) or not item.strip() for item in tools):
        raise ValueError("Invalid tool denials")
    return {item.strip() for item in tools}


def update(source, target):
    _, incoming, _ = parse(source)
    match, current, nodes = parse(target)
    if not current.get("name") or incoming.get("name") != current["name"]:
        raise ValueError("Profile identities differ")
    header, newline = match[3], match[2]
    changed = {}
    replacements = []
    for field in SYNC_FIELDS:
        if field not in incoming:
            continue
        value = incoming[field]
        if not valid(field, value):
            raise ValueError(f"Invalid {field}")
        if type(current.get(field)) is type(value) and current[field] == value:
            continue
        if field == "disallowedTools":
            incoming_denials = denials(value)
            if field in current and not denials(current[field]).issubset(incoming_denials):
                raise ValueError("Refusing to remove existing tool denials")
        changed[field] = value
        encoded = json.dumps(value, ensure_ascii=False)
        if field not in nodes:
            header += f"{field}: {encoded}{newline}"
            continue
        node = nodes[field]
        start, end = node.start_mark.index, node.end_mark.index
        # Block sequence end marks include comments up to the next sibling.
        if isinstance(node, yaml.SequenceNode) and not node.flow_style and node.value:
            end = node.value[-1].end_mark.index
        end = start + len(header[start:end].rstrip())
        if start and header[start - 1] == ":":
            encoded = " " + encoded
        replacements.append((start, end, encoded))
    if not changed:
        return target, ()
    for start, end, encoded in sorted(replacements, reverse=True):
        header = header[:start] + encoded + header[end:]
    result = match[1] + header + target[match.start(4) :]
    _, checked, _ = parse(result)
    if checked != {**current, **changed}:
        raise ValueError("Metadata verification failed")
    return result, tuple(changed)


def read(path):
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, "rb") as stream:
        info = os.fstat(fd)
        if not stat.S_ISREG(info.st_mode):
            raise ValueError("Expected a regular profile")
        return info, stream.read().decode("utf-8")


def plan(source, target):
    changes = []
    problems = []
    for path in sorted(target.glob("*.md")):
        origin = source / path.name
        try:
            if path.is_symlink():
                resolved = path.resolve(strict=True)
                if resolved.parent != target or resolved.suffix != ".md" or not resolved.is_file():
                    raise ValueError("Unsafe profile alias")
                if origin.is_symlink() and origin.resolve(strict=True) not in (resolved, source / resolved.name):
                    raise ValueError("Unexpected source alias")
                continue
            if origin.is_symlink():
                if origin.resolve(strict=True) == path:
                    continue
                raise ValueError("Unexpected source link")
            if not origin.exists():
                continue
            _, incoming = read(origin)
            info, before = read(path)
            if info.st_nlink != 1:
                raise ValueError("Shared destination inode")
            updated, keys = update(incoming, before)
            if keys:
                changes.append((path, info, before, updated, keys))
        except (OSError, ValueError, yaml.YAMLError, RecursionError, OverflowError, RuntimeError):
            problems.append(json.dumps(path.name))
    if problems:
        raise SystemExit("Invalid, broken or unsafe profile pairs: " + ", ".join(problems))
    return changes


def replace(path, original, before, updated):
    fd, temporary = tempfile.mkstemp(dir=path.parent, prefix=".agent-sync-")
    try:
        with os.fdopen(fd, "wb") as stream:
            stream.write(updated.encode("utf-8"))
            stream.flush()
            os.fchmod(stream.fileno(), stat.S_IMODE(original.st_mode) & 0o777)
            os.fsync(stream.fileno())
        current, text = read(path)
        if not os.path.samestat(current, original) or current.st_mode != original.st_mode or text != before:
            raise ValueError("Concurrent profile edit")
        os.replace(temporary, path)
    finally:
        Path(temporary).unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument(
        "--source", type=Path, default=Path(os.getenv("CLAUDE_CONFIG_DIR") or Path.home() / ".claude") / "agents"
    )
    parser.add_argument("--target", type=Path, default=ROOT / "agents")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--apply", action="store_true")
    mode.add_argument("--dry-run", action="store_true", help="Preview changes (default)")
    args = parser.parse_args()
    for folder in (args.source, args.target):
        if folder.is_symlink() or not folder.is_dir():
            parser.error("Expected existing unlinked profile directories")
    changes = plan(args.source.resolve(), args.target.resolve())
    for path, info, before, updated, keys in changes:
        if args.apply:
            replace(path, info, before, updated)
        print("Updated" if args.apply else "Would update", json.dumps(path.name), ", ".join(keys))
    print(f"Total: {sum(len(item[-1]) for item in changes)} field updates")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError):
        sys.exit("Profile synchronization stopped. Inspect file access and concurrent changes.")
