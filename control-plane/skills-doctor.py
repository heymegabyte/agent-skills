#!/usr/bin/env python3
"""Read-only file-backed skill inventory; never reads OAuth or contacts a service.

Reference documents for default state directories:
https://docs.openclaw.ai/tools/skills (workspace > project .agents > personal
.agents > managed > workshop > bundled > extraDirs/plugin; same-name wins).
https://agentskills.io/specification (required name/description; descriptions
1..1024 characters; progressive disclosure loads bodies only on activation).

This inventories known host roots, NOT OpenClaw's live eligibility/snapshot,
plugins, bundled catalog or configured allowlists. Canonical extra directories
are recommendations, not proof of Gateway loading. Folder/name mismatches are
portability warnings: OpenClaw permits grouped organization by metadata name.
The dependency-free metadata reader supports ordinary single-line YAML strings
and literal/folded block scalars for required fields, not general YAML.
"""

import argparse
import json
import math
import os
import re
import stat
from pathlib import Path

IGNORED = {".git", "node_modules", "__pycache__", ".venv", ".cache"}


MAX_HEADER_BYTES = 128 * 1024
MAX_REGISTRY_BYTES = 1024 * 1024


def open_regular(path):
    fd = os.open(path, os.O_RDONLY | os.O_NONBLOCK)
    try:
        if not stat.S_ISREG(os.fstat(fd).st_mode):
            raise ValueError("expected a regular file")
        return os.fdopen(fd, "rb")
    except BaseException:
        os.close(fd)
        raise


def header(path):
    lines = []
    remaining = MAX_HEADER_BYTES
    with open_regular(path) as stream:
        while True:
            raw = stream.readline(remaining + 1)
            if not raw:
                raise ValueError("unterminated YAML frontmatter")
            remaining -= len(raw)
            if remaining < 0:
                raise ValueError("YAML frontmatter exceeds inventory limit")
            line = raw.decode("utf-8").rstrip("\r\n")
            if not lines and line.rstrip() != "---":
                raise ValueError("missing YAML frontmatter")
            if lines and line.rstrip() == "---":
                return lines
            lines.append(line)


def scalar(key, value, lines, start):
    if value.startswith('"'):
        try:
            text, end = json.JSONDecoder().raw_decode(value)
        except json.JSONDecodeError:
            raise ValueError("unsupported quoted scalar: " + key) from None
        if not re.fullmatch(r"(?:\s+#.*)?", value[end:]):
            raise ValueError("invalid quoted scalar: " + key)
        return text
    if value.startswith("'"):
        match = re.fullmatch(r"'((?:[^']|'')*)'(?:\s+#.*)?", value)
        if not match:
            raise ValueError("invalid quoted scalar: " + key)
        return match[1].replace("''", "'")
    value = re.split(r"\s+#", value, maxsplit=1)[0].strip()
    if value in ("|", ">", "|-", ">-", "|+", ">+"):
        block = []
        for index in range(start, len(lines)):
            following = lines[index]
            if following and not following[0].isspace():
                break
            block.append(following.strip())
        return ("\n" if value.startswith("|") else " ").join(block).strip()
    if (
        value.startswith(("[", "{", "&", "*", "!", "#", ">", "|"))
        or re.search(r":(?:\s|$)", value)
        or value.lower() in ("null", "~", "true", "false")
        or re.fullmatch(r"[-+]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[Ee][-+]?[0-9]+)?", value)
    ):
        raise ValueError("required field must be a string: " + key)
    return value


def metadata(path):
    lines = header(path)
    fields = {}
    for i, line in enumerate(lines[1:], 1):
        match = re.fullmatch(r"(name|description):(?:\s+(.*))?", line.rstrip())
        if not match:
            continue
        key, value = match.groups()
        if key in fields:
            raise ValueError("duplicate required field: " + key)
        fields[key] = scalar(key, value or "", lines, i + 1)
    name, description = fields.get("name", ""), fields.get("description", "")
    if not isinstance(name, str) or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", name) or len(name) > 64:
        raise ValueError("name must be a nonempty lowercase kebab-case string, at most 64 characters")
    if not isinstance(description, str) or not description.strip() or len(description) > 1024:
        raise ValueError("description must contain 1..1024 characters")
    description.encode("utf-8")
    return name, description


def scan(root, source, canonical, issues):
    entries = []

    def walk(directory, depth, ancestors):
        try:
            visit(directory, depth, ancestors)
        except (OSError, RuntimeError, ValueError):
            issues.append({"severity": "error", "code": "unreadable-root", "path": str(directory), "source": source})

    def outside(path, resolved):
        if source == "canonical" and not resolved.is_relative_to(canonical.resolve(strict=True)):
            issues.append({"severity": "error", "code": "external-canonical-link", "path": str(path), "source": source})
            return True
        return False

    def visit(directory, depth, ancestors):
        if directory.is_symlink() and not directory.exists():
            issues.append({"severity": "error", "code": "dangling-link", "path": str(directory), "source": source})
            return
        if not directory.is_dir():
            if depth == 0 and directory.exists():
                issues.append(
                    {"severity": "error", "code": "unreadable-root", "path": str(directory), "source": source}
                )
            return
        resolved = directory.resolve(strict=True)
        if outside(directory, resolved):
            return
        if resolved in ancestors:
            issues.append({"severity": "error", "code": "symlink-cycle", "path": str(directory), "source": source})
            return
        skill = directory / "SKILL.md"
        if skill.is_symlink() and not skill.exists():
            issues.append({"severity": "error", "code": "dangling-link", "path": str(skill), "source": source})
            return
        if skill.exists():
            try:
                resolved_skill = skill.resolve(strict=True)
                if outside(skill, resolved_skill):
                    return
                name, description = metadata(skill)
                entry = {
                    "name": name,
                    "description": description,
                    "path": str(skill),
                    "resolvedPath": str(resolved_skill),
                    "source": source,
                    "canonical": resolved_skill.is_relative_to(canonical),
                    "descriptionBytes": len(description.encode("utf-8")),
                }
                entries.append(entry)
                if name != directory.name:
                    issues.append(
                        {
                            "severity": "warning",
                            "code": "portable-directory-name-mismatch",
                            "path": str(skill),
                            "name": name,
                        }
                    )
            except (ValueError, OSError, UnicodeError) as exc:
                issues.append({"severity": "error", "code": "invalid-metadata", "path": str(skill), "detail": str(exc)})
            return
        if depth >= 6:
            if any(p.is_dir() and p.name not in IGNORED for p in directory.iterdir()):
                issues.append({"severity": "warning", "code": "depth-limit", "path": str(directory), "source": source})
            return
        try:
            children = sorted(directory.iterdir())
        except OSError as exc:
            issues.append({"severity": "error", "code": "unreadable-root", "path": str(directory), "detail": str(exc)})
            return
        for child in children:
            if child.name not in IGNORED:
                walk(child, depth + 1, ancestors | {resolved})

    walk(root, 0, set())
    return entries


def precedence(layers):
    """Layers highest first; inventory same-name overrides without loading bodies."""
    winners, overrides = {}, []
    for entries in layers:
        for entry in entries:
            name = entry["name"]
            if name in winners:
                overrides.append({"name": name, "winner": winners[name]["path"], "shadowed": entry["path"]})
            else:
                winners[name] = entry
    return list(winners.values()), overrides


def unique_mapping(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("duplicate registry key")
    return result


def profiles(home):
    registry = home / ".claw-router/config.json"
    result = {}
    try:
        try:
            stream = open_regular(registry)
        except FileNotFoundError:
            if registry.is_symlink():
                raise ValueError from None
            return result
        with stream:
            payload = stream.read(MAX_REGISTRY_BYTES + 1)
        if len(payload) > MAX_REGISTRY_BYTES:
            raise ValueError
        data = json.loads(payload, object_pairs_hook=unique_mapping)
        if not isinstance(data, dict) or not isinstance(data.get("accounts"), list):
            raise ValueError
        for index, account in enumerate(data["accounts"], 1):
            if not isinstance(account, dict):
                raise ValueError
            if account.get("provider") != "claude":
                continue
            name = account.get("name", f"unnamed-{index}")
            raw = account.get("configDir")
            if not isinstance(name, str) or not name.strip() or not name.isprintable() or name in result:
                raise ValueError
            if not isinstance(raw, str) or not raw.isprintable():
                raise ValueError
            profile = home.resolve() / raw[2:] if raw.startswith("~/") else Path(raw)
            if not profile.is_absolute() or ".." in profile.parts or home.resolve() not in profile.resolve().parents:
                raise ValueError
            target = profile / "skills"
            if home.resolve() not in target.resolve().parents:
                raise ValueError
            result[name] = target
    except (OSError, ValueError, TypeError, RuntimeError):
        raise ValueError("invalid router registry") from None
    return result


def diagnose(root, home):
    issues = []
    try:
        resolved_root = root.resolve(strict=True)
    except (OSError, RuntimeError):
        resolved_root = root.absolute()
    candidates = scan(root, "canonical", resolved_root, issues)

    def rank(entry):
        path = Path(entry["path"]).relative_to(root)
        return (path.parts[0].startswith("."), len(path.parts), str(path))

    canonical, duplicates = precedence([sorted(candidates, key=rank)])
    if not canonical:
        issues.append({"severity": "error", "code": "empty-canonical-source", "path": str(root)})
    roots = {
        "codex": home / ".codex/skills",
        "claude-default": home / ".claude/skills",
        "opencode": home / ".config/opencode/skills",
        "openclaw-managed": home / ".openclaw/skills",
        "personal-agents": home / ".agents/skills",
    }
    try:
        roots.update({"claude-profile:" + name: path for name, path in profiles(home).items()})
    except ValueError:
        issues.append({"severity": "error", "code": "invalid-router-registry"})
    runtimes = {}
    for label, path in roots.items():
        entries = scan(path, label, resolved_root, issues)
        winning, collisions = precedence([entries])
        runtimes[label] = {
            "root": str(path),
            "exists": path.exists(),
            "skills": winning,
            "sameRootCollisions": collisions,
            "canonicalCount": sum(e["canonical"] for e in winning),
        }
        if label.startswith(("codex", "claude", "opencode")) and not entries:
            issues.append({"severity": "warning", "code": "no-runtime-skills", "runtime": label, "path": str(path)})
    openclaw, overrides = precedence(
        [runtimes["personal-agents"]["skills"], runtimes["openclaw-managed"]["skills"], canonical]
    )
    total_bytes = sum(e["descriptionBytes"] for e in canonical)
    return {
        "schemaVersion": 1,
        "ok": not any(i["severity"] == "error" for i in issues),
        "canonical": {
            "repository": "heymegabyte/agent-skills",
            "root": str(resolved_root),
            "skills": canonical,
            "sameRootCollisions": duplicates,
        },
        "runtimes": runtimes,
        "openclawKnownGlobalPrecedence": {
            "skills": openclaw,
            "overrides": overrides,
            "scope": "default state directory only, personal-agents > managed > proposed canonical extraDirs; live configuration, workspace, bundled and plugin roots not inspected",
        },
        "descriptionBudget": {
            "skillCount": len(canonical),
            "utf8Bytes": total_bytes,
            "approxTokens": math.ceil(total_bytes / 4),
            "estimateMethod": "UTF-8 bytes / 4; not a tokenizer or measured prompt usage",
        },
        "issues": issues,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parent.parent)
    parser.add_argument("--home", type=Path, default=Path.home())
    args = parser.parse_args()
    result = diagnose(args.root, args.home)
    print(json.dumps(result, indent=2))
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
