"""Validate the portable pack format and resolve files without running helpers."""

import json
import re
import stat
import sys
from collections import defaultdict
from pathlib import Path

from skill_metadata import SkillLoader, yaml


def load(path, text):
    try:
        return yaml.load(text, Loader=SkillLoader)
    except (yaml.YAMLError, ValueError, RecursionError, OverflowError) as exc:
        raise ValueError(f"{path}: invalid YAML ({exc})") from exc


def pack_directory(root):
    try:
        mode = root.lstat().st_mode
    except FileNotFoundError:
        return False
    if not stat.S_ISDIR(mode):
        raise ValueError(f"{root}: expected a local pack directory")
    return True


PACK_NAME = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")


def named_pack(root, name):
    if not PACK_NAME.fullmatch(name):
        raise ValueError("invalid pack name")
    if not pack_directory(root):
        return []
    try:
        return read_pack(root / f"{name}.yml")
    except FileNotFoundError:
        return []


def read_pack(path):
    if path.suffix != ".yml" or not PACK_NAME.fullmatch(path.stem):
        raise ValueError(f"{path}: invalid pack filename")
    if not stat.S_ISREG(path.lstat().st_mode):
        raise ValueError(f"{path}: expected a regular pack file")
    text = path.read_text(encoding="utf-8")
    data = load(path, text)
    if not isinstance(data, dict) or set(data) != {"name", "description", "members"}:
        raise ValueError(f"{path}: expected name, description and members")
    if data["name"] != path.stem:
        raise ValueError(f"{path}: name must match the pack slug")
    desc = data["description"]
    if not isinstance(desc, str) or not desc.strip() or len(desc.splitlines()) != 1:
        raise ValueError(f"{path}: expected a one-line description")
    members = data["members"]
    if not isinstance(members, list) or not members or not all(isinstance(m, str) for m in members):
        raise ValueError(f"{path}: expected a nonempty list of members")
    if len(set(members)) != len(members):
        raise ValueError(f"{path}: duplicate member")
    if not text.rstrip("\n").endswith("\nmembers:\n" + "\n".join("  - " + m for m in members)):
        raise ValueError(f"{path}: use a final members block with two-space plain list entries")
    for member in members:
        if not re.fullmatch(r"(?:rules/|bin/|[0-9]{2}-)[a-zA-Z0-9_-]+", member):
            raise ValueError(f"{path}: invalid member {member!r}")
    return members


def declarations(root):
    if not pack_directory(root):
        return {}
    return {path.stem: read_pack(path) for path in sorted(root.iterdir()) if path.name.endswith(".yml")}


def pack_members():
    packs = {name: set(ids) for name, ids in declarations(Path("_packs")).items()}
    if not packs:
        raise ValueError("No _packs/*.yml files found")
    return packs


def rule_files():
    root = Path("rules")
    if not stat.S_ISDIR(root.lstat().st_mode):
        raise ValueError("rules: expected a local directory")
    files = sorted(path for path in root.iterdir() if path.name.endswith(".md"))
    for path in files:
        if not stat.S_ISREG(path.lstat().st_mode):
            raise ValueError(f"{path}: expected a regular rule file")
    return files


def claims(packs, paths):
    drift = []
    count = 0
    for path in paths:
        text = path.read_text(encoding="utf-8-sig")
        lines = text.splitlines()
        if not lines or lines[0].rstrip() != "---":
            continue
        end = next((i for i, line in enumerate(lines[1:], 1) if line.rstrip() == "---"), None)
        if end is None:
            raise ValueError(f"{path}: unterminated metadata")
        fields = load(path, "\n".join(lines[1:end]))
        if not isinstance(fields, dict):
            raise ValueError(f"{path}: expected metadata mapping")
        if "pack" not in fields:
            continue
        count += 1
        claim = fields["pack"]
        if not isinstance(claim, str) or not claim.strip():
            raise ValueError(f"{path}: expected a pack name")
        key = "rule" if path.parent == Path("rules") else "skill"
        name = path.stem if key == "rule" else path.parent.name
        member = "rules/" + name if key == "rule" else name
        actual = [p for p, members in packs.items() if member in members]
        if claim not in actual:
            kind = "pack_file_missing" if claim not in packs else f"{key}_not_in_claimed_pack"
            drift.append({key: name, "claimed_pack": claim, "actual_packs": actual, "kind": kind})
    return count, drift


def regular_source(path, kind):
    try:
        mode = path.lstat().st_mode
    except FileNotFoundError:
        return False
    if not stat.S_ISREG(mode):
        raise ValueError(f"{path}: expected a regular {kind} file")
    return True


def check_overlaps(owners):
    reviewed = {}
    path = Path(".validate-packs-ignore")
    if regular_source(path, "review"):
        for line in path.read_text(encoding="utf-8").splitlines():
            words = line.partition("#")[0].split()
            if not words:
                continue
            slug, *names = words
            if (
                not re.fullmatch(r"[a-zA-Z0-9_-]+", slug)
                or slug in reviewed
                or len(names) < 3
                or len(names) != len(set(names))
                or not all(PACK_NAME.fullmatch(name) for name in names)
            ):
                raise ValueError(f"{path}: invalid overlap review for {slug}")
            reviewed[slug] = set(names)
    warnings = []
    for slug in sorted(set(owners) | set(reviewed)):
        actual = owners.get(slug, set())
        if slug in reviewed and actual != reviewed[slug]:
            warnings.append(f"{slug}: review expired, current packs {sorted(actual)}")
        elif len(actual) >= 3 and slug not in reviewed:
            warnings.append(f"{slug}: review overlap across {sorted(actual)}")
    return warnings


def verify(packs):
    files = set()
    owners = defaultdict(set)
    for name, members in packs.items():
        files.add(f"_packs/{name}.yml")
        for member in sorted(members):
            if member.startswith("rules/"):
                candidates = [member + ".md"]
                owners[member[6:]].add(name)
            elif member.startswith("bin/"):
                candidates = [member + ext for ext in ("", ".mjs", ".js", ".ts", ".py", ".sh")]
            else:
                candidates = [member + "/SKILL.md"]
            parent = Path(candidates[0]).parent
            if not stat.S_ISDIR(parent.lstat().st_mode):
                raise ValueError(f"{name}.yml: {parent}: expected a local directory")
            matches = [p for p in candidates if regular_source(Path(p), "member")]
            if len(matches) != 1:
                raise ValueError(f"{name}.yml: expected one file for {member}, found {matches}")
            files.add(matches[0])
    rules = rule_files()
    skills = sorted(p / "SKILL.md" for p in Path().glob("[0-9][0-9]-*") if p.is_dir())
    missing = [str(p) for p in rules + skills if str(p) not in files]
    if missing:
        raise ValueError(f"Unreferenced rules or categories: {missing}")
    _, drift = claims(packs, rules + skills)
    if drift:
        raise ValueError(f"Incorrect pack claims: {drift}")
    warnings = check_overlaps(owners)
    return {
        "files": sorted(files),
        "warnings": warnings,
        "packs": len(packs),
        "rules": len(rules),
        "skills": len(skills),
    }


def main():
    packs = pack_members()
    if sys.argv[1] == "claims":
        rules = rule_files()
        count, drift = claims(packs, rules)
        print(
            json.dumps({"drift": drift, "total_rules": count, "total_packs": len(packs), "skipped": len(rules) - count})
        )
    else:
        print(json.dumps(verify(packs)))


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError) as error:
        sys.exit(str(error))
