#!/usr/bin/env python3
"""Run deterministic offline routing cases. Exit 1 on mismatches or 2 on invalid evidence."""

from __future__ import annotations

import importlib.util
import json
import os
import sqlite3
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ROUTER_PATH = ROOT / "bin" / "skill-router.py"
CASES_PATH = ROOT / "evals" / "router-routing-cases.json"
ASSERTIONS = ("required", "required_trigger_matches", "forbidden_trigger_matches")


def _unique_fields(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"Duplicate JSON field {key!r}")
        result[key] = value
    return result


def load_cases(path: str | Path, known_ids: set[str]) -> list[dict]:
    """Return validated v1 cases. Raise ValueError for invalid data or OSError on read failure."""
    fixture = json.loads(Path(path).read_text(encoding="utf-8"), object_pairs_hook=_unique_fields)
    if not isinstance(fixture, dict) or set(fixture) != {"version", "cases"}:
        raise ValueError("Expected only version and cases")
    if type(fixture["version"]) is not int or fixture["version"] != 1:
        raise ValueError("Expected routing fixture version 1")
    cases = fixture["cases"]
    if not isinstance(cases, list) or not cases:
        raise ValueError("Expected a nonempty cases array")
    seen = set()
    for index, case in enumerate(cases):
        if not isinstance(case, dict) or case.keys() - {"id", "prompt", *ASSERTIONS}:
            raise ValueError(f"Invalid object or unexpected field in cases[{index}]")
        for field in ("id", "prompt"):
            if not isinstance(case.get(field), str) or not case[field].strip():
                raise ValueError(f"Expected nonblank cases[{index}].{field}")
        name = case["id"]
        if name != name.strip() or name in seen:
            raise ValueError(f"Duplicate or padded case ID {name!r}")
        seen.add(name)
        for field in ASSERTIONS:
            targets = case.get(field, [])
            if not isinstance(targets, list):
                raise ValueError(f"{name}: expected an array for {field}")
            for target in targets:
                if not isinstance(target, str) or target not in known_ids:
                    raise ValueError(f"{name}: unknown target {target!r} in {field}")
            if len(set(targets)) != len(targets):
                raise ValueError(f"{name}: duplicate target in {field}")
        if not any(case.get(field) for field in ASSERTIONS):
            raise ValueError(f"{name}: expected at least one assertion")
        if set(case.get("required_trigger_matches", [])).intersection(case.get("forbidden_trigger_matches", [])):
            raise ValueError(f"{name}: a trigger cannot be both required and forbidden")
    return cases


def load_router():
    spec = importlib.util.spec_from_file_location("skill_router_eval", ROUTER_PATH)
    if spec is None or spec.loader is None:
        raise ImportError("Cannot load the local skill router")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _selection(router, case, known_ids):
    result = router.cmd_route(case["prompt"], cwd=str(ROOT), offline=True)
    name = case["id"]
    if not isinstance(result, dict) or not isinstance(result.get("selected"), list):
        raise ValueError(f"{name}: invalid router result")
    if result.get("dependency_errors") != []:
        raise ValueError(f"{name}: missing or failed dependency check")
    if not result["selected"] and not case.get("required") and not case.get("required_trigger_matches"):
        raise ValueError(f"{name}: empty selection provides no evidence for a negative-only case")
    seen = set()
    for row in result["selected"]:
        if not isinstance(row, dict) or not isinstance(row.get("id"), str) or row["id"] not in known_ids:
            raise ValueError(f"{name}: unknown selection")
        if row["id"] in seen or not isinstance(row.get("reason"), str) or not row["reason"].strip():
            raise ValueError(f"{name}: duplicate selection or invalid reason")
        seen.add(row["id"])
    return result["selected"]


def evaluate(router):
    known_ids = {item["id"] for item in router.discover_skills()}
    cases = load_cases(CASES_PATH, known_ids)
    failed, results = False, []
    for case in cases:
        first = _selection(router, case, known_ids)
        second = _selection(router, case, known_ids)
        selected = {row["id"]: row["reason"] for row in first}
        triggers = {key for key, reason in selected.items() if reason == "trigger-match"}
        missing = [key for key in case.get("required", []) if key not in selected]
        missing_triggers = [key for key in case.get("required_trigger_matches", []) if key not in triggers]
        forbidden = [key for key in case.get("forbidden_trigger_matches", []) if key in triggers]
        results.append(
            {
                "id": case["id"],
                "missing": missing,
                "missing_trigger_matches": missing_triggers,
                "forbidden": forbidden,
                "deterministic": first == second,
            }
        )
        if missing or missing_triggers or forbidden or first != second:
            failed = True
    print(json.dumps({"status": "fail" if failed else "pass", "cases": results}, indent=2))
    return 1 if failed else 0


def main() -> int:
    try:
        with tempfile.TemporaryDirectory(prefix="agent-skills-router-eval-") as directory:
            os.environ["AGENT_SKILLS_DISABLE_EMBEDDINGS"] = "1"
            os.environ["AGENT_SKILLS_ROOT"] = str(ROOT)
            os.environ["AGENT_SKILLS_STATE_ROOT"] = directory
            os.environ.pop("AGENT_SKILLS_TELEMETRY_PATH", None)
            return evaluate(load_router())
    except (ValueError, OSError, ImportError, sqlite3.Error) as error:
        print(json.dumps({"status": "fail", "cases": [], "error": str(error)}))
        return 2


if __name__ == "__main__":
    sys.exit(main())
