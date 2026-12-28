"""Numbered category metadata checks for the shell audit commands."""

import json
import stat
import sys
from pathlib import Path

from pack_contract import pack_members
from skill_metadata import parse_skill


def submodule_manifests():
    # A manifest glob alone silently skips an empty or incomplete category.
    paths = []
    for category in sorted(Path().iterdir()):
        if not category.match("[0-9][0-9]-*"):
            continue
        mode = category.lstat().st_mode
        if stat.S_ISLNK(mode):
            raise ValueError(f"Expected a local category at {category}")
        if stat.S_ISDIR(mode):
            manifest = category / "SKILL.md"
            if not stat.S_ISREG(manifest.lstat().st_mode):
                raise ValueError(f"Expected a local regular file at {manifest}")
            paths.append(manifest)
    if not paths:
        raise ValueError("No numbered skill categories found")
    return paths


def local_module(target):
    try:
        return stat.S_ISREG(target.lstat().st_mode)
    except FileNotFoundError:
        return False


def audit(mode, meta):
    packs = pack_members() if mode == "pack-claim" else {}
    drift = []
    paths = submodule_manifests() if mode == "submodules" else sorted(Path().glob("[0-9][0-9]-*/SKILL.md"))
    total = 0
    for path in paths:
        skill = path.parent.name
        errors = []
        fields, _ = parse_skill(path, path.read_text(encoding="utf-8"), errors.append)
        if mode == "required-fields":
            missing = [k for k in ("name", "description", "priority", "pack") if not str(fields.get(k) or "").strip()]
            if missing or errors:
                drift.append({"skill": skill, "missing": " ".join(missing), "errors": errors})
        elif mode == "pack-claim":
            claim = fields.get("pack")
            actual = sorted(key for key, members in packs.items() if skill in members)
            if not isinstance(claim, str) or claim not in actual or errors:
                if not isinstance(claim, str) or errors:
                    kind = "invalid_metadata"
                elif claim not in packs:
                    kind = "pack_file_missing"
                else:
                    kind = "skill_not_in_claimed_pack"
                drift.append(
                    {
                        "skill": skill,
                        "claimed_pack": claim if isinstance(claim, str) else None,
                        "actual_packs": actual,
                        "kind": kind,
                        "errors": errors,
                    }
                )
        elif errors:
            drift.append({"skill": skill, "submodule": None, "expected_path": str(path), "errors": errors})
        else:
            for module in fields.get("submodules", []):
                total += 1
                target = path.parent / module
                if not local_module(target):
                    drift.append({"skill": skill, "submodule": module, "expected_path": str(target)})

    status = int(bool(drift))
    if mode == "required-fields":
        summary = {"compliant": len(paths) - len(drift), "non_compliant": len(drift), "exit": status}
    elif mode == "pack-claim":
        summary = {"total_skills": len(paths), "total_packs": len(packs), "drift_count": len(drift), "exit": status}
    else:
        summary = {"total_skills": len(paths), "total_submodules": total, "drift_count": len(drift), "exit": status}
    if meta:
        print(json.dumps({**json.loads(meta), "drift": drift, "summary": summary}, separators=(",", ":")))
    else:
        for row in drift:
            problem = row.get("missing") or row.get("submodule") or row.get("kind") or ""
            print(row["skill"], problem, *row.get("errors", []), file=sys.stderr)
        print(mode, "·", len(paths), "skills ·", len(drift), "issues", file=sys.stderr)
    return status


if __name__ == "__main__":
    try:
        sys.exit(audit(sys.argv[1], sys.argv[2]))
    except (OSError, ValueError) as exc:
        if sys.argv[1] == "submodules":
            print("Submodule audit incomplete:", ascii(str(exc)), file=sys.stderr)
            sys.exit(2)
        sys.exit(str(exc))
