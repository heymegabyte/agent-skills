"""Plan an additive Paperclip sync offline. Never sends requests or reads credentials."""

import argparse
import json
import sys
from pathlib import Path
from uuid import UUID


def checked_id(value):
    if not isinstance(value, str) or str(UUID(value)) != value:
        raise ValueError("Expected canonical UUIDs for company and selected skills.")
    return value


def plan(company, library, snapshot, requested):
    """Return only the delta of reviewed library UUIDs, with existing pins intact."""
    checked_id(company)
    if not isinstance(library, list) or not isinstance(snapshot, dict) or not requested:
        raise ValueError("Supply a company library, an agent snapshot and reviewed skill IDs.")
    if snapshot.get("supported") is not True or snapshot.get("mode") not in ("persistent", "ephemeral"):
        raise ValueError("Unsupported sync. Verify skill delivery inside the agent runtime.")
    if snapshot.get("warnings") != []:
        raise ValueError("Resolve adapter warnings before planning changes.")
    catalog, keys = {}, set()
    for row in library:
        if not isinstance(row, dict) or row.get("companyId") != company:
            raise ValueError("Library company mismatch.")
        ident = checked_id(row.get("id"))
        key, slug = row.get("key"), row.get("slug")
        if not all(isinstance(s, str) and s.strip() for s in (key, slug)):
            raise ValueError("Missing skill key or slug.")
        if ident in catalog or key in keys:
            raise ValueError("Duplicate skill UUID or key in library.")
        catalog[ident] = (key, slug)
        keys.add(key)

    current = snapshot.get("desiredSkills")
    entries = snapshot.get("entries")
    if not isinstance(current, list) or not all(isinstance(k, str) and k for k in current):
        raise ValueError("Missing canonical desiredSkills snapshot.")
    if not isinstance(entries, list) or not all(isinstance(row, dict) for row in entries):
        raise ValueError("Invalid runtime entries.")
    selected = sorted({checked_id(ident) for ident in requested})
    if any(ident not in catalog for ident in selected):
        raise ValueError("A requested UUID is outside the approved company library.")
    retained = set(current)
    for row in snapshot.get("desiredSkillEntries", []):
        if not isinstance(row, dict) or row.get("key") not in retained:
            raise ValueError("Versioned assignments disagree with the current selection.")
    collisions, additions = {}, []
    for ident in selected:
        key, slug = catalog[ident]
        if slug in collisions and collisions[slug] != key:
            raise ValueError("Two selected skills share a runtime name.")
        collisions[slug] = key
        for row in entries:
            if row.get("runtimeName") == slug and row.get("key") != key:
                raise ValueError("A runtime name is already in use. Review before attaching.")
            if row.get("key") == key and row.get("state") in ("stale", "missing", "external"):
                raise ValueError("Resolve stale, missing or externally installed skills first.")
        if key not in retained:
            additions.append(ident)
    return {"mode": "add", "desiredSkills": additions} if additions else None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--company", required=True, help="verified company UUID")
    parser.add_argument("--library", type=Path, required=True, help="company skills GET response")
    parser.add_argument("--snapshot", type=Path, required=True, help="agent skills GET response")
    parser.add_argument("--skill", action="append", required=True, help="reviewed skill UUID, repeatable")
    parser.add_argument("--confirmed-add", action="store_true",
                        help="the deployed API supports mode=add, verified independently")
    args = parser.parse_args()
    if not args.confirmed_add:
        parser.error("Verify additive semantics in the deployed server before generating a delta.")
    try:
        library = json.loads(args.library.read_text(encoding="utf-8"))
        snapshot = json.loads(args.snapshot.read_text(encoding="utf-8"))
        result = plan(args.company, library, snapshot, args.skill)
    except (OSError, UnicodeError, json.JSONDecodeError, TypeError) as exc:
        print("Invalid or unreadable snapshot (%s)." % type(exc).__name__, file=sys.stderr)
        return 2
    except ValueError as exc:
        print(str(exc), file=sys.stderr)
        return 2
    if result is None:
        print("Already desired. Check runtime delivery separately.", file=sys.stderr)
    else:
        print(json.dumps(result))
    return 0


if __name__ == "__main__":
    sys.exit(main())
