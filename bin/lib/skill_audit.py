"""Numbered category metadata checks for the shell audit commands."""

import json
import sys
from pathlib import Path

from skill_metadata import SkillLoader, parse_skill, yaml


def pack_members():
    packs = {}
    for path in sorted(Path("_packs").glob("*.yml")):
        try:
            data = yaml.load(path.read_text(encoding="utf-8"), Loader=SkillLoader)
        except (ValueError, yaml.YAMLError) as exc:
            sys.exit(f"{path}: {exc}")
        members = data.get("members") if isinstance(data, dict) else None
        if not isinstance(members, list) or not all(isinstance(item, str) for item in members):
            sys.exit(f"{path}: expected a list of members")
        packs[path.stem] = set(members)
    return packs


def audit(mode, meta):
    packs = pack_members() if mode == "pack-claim" else {}
    drift = []
    paths = sorted(Path().glob("[0-9][0-9]-*/SKILL.md"))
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
                if not target.is_file():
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
    sys.exit(audit(sys.argv[1], sys.argv[2]))
