#!/usr/bin/env python3
"""Validate the intent-complete/context-hydrated doctrine contract."""

from pathlib import Path
import json
import sys


REQUIRED = {
    "rules/intent-complete-delivery.md": (
        "The literal request is the floor",
        "Authority is the ceiling",
        "Evidence ladder",
        "DONE requires evidence",
    ),
    "rules/context-hydration.md": (
        "decision-complete, not repository-complete",
        "Sufficiency gate",
        "Same-turn execution",
        "immediately apply them in the same turn",
    ),
    "rules/production-delivery-closure.md": (
        "Ordered release boundary",
        "Commit only the tested tree",
        "production domain with smoke tests and critical E2E journeys",
        "serialized integrity boundary",
        "Fail closed",
    ),
    "CLAUDE.md": (
        "Intent-complete delivery",
        "apply it in the same turn",
        "Production delivery closure",
        "normal push of that exact commit to `main`",
    ),
    "CODEX.md": ("Production Delivery Closure", "production smoke and critical E2E"),
    "GEMINI.md": ("Production Delivery Closure", "production smoke and critical E2E"),
    "AGENTSKILLS.md": ("literal request is the floor", "Planning and implementation stay in the same turn"),
    "_kernel/standards.md": ("## #intent", "OpenSpec planning → apply → verify in the same turn"),
    "rules/openspec-operating-contract.md": (
        "Same-turn phase continuity is mandatory when possible",
        "Never make the user repeat “apply the change”",
    ),
}


def validate(root: Path) -> list[str]:
    failures: list[str] = []
    for relative, phrases in REQUIRED.items():
        path = root / relative
        if not path.is_file():
            failures.append(f"missing {relative}")
            continue
        text = path.read_text()
        for phrase in phrases:
            if phrase not in text:
                failures.append(f"{relative}: missing contract phrase {phrase!r}")

    pack = root / "_packs/core.yml"
    if pack.is_file():
        text = pack.read_text()
        for member in (
            "rules/intent-complete-delivery",
            "rules/context-hydration",
            "rules/production-delivery-closure",
        ):
            if f"  - {member}\n" not in text:
                failures.append(f"_packs/core.yml: missing {member}")
    else:
        failures.append("missing _packs/core.yml")

    codex_manifest = root / ".codex-plugin/plugin.json"
    if codex_manifest.is_file():
        files = json.loads(codex_manifest.read_text()).get("files", [])
        if "rules/production-delivery-closure.md" not in files:
            failures.append(".codex-plugin/plugin.json: missing production delivery rule")
    else:
        failures.append("missing .codex-plugin/plugin.json")

    opencode_manifest = root / ".opencode/config.json"
    if opencode_manifest.is_file():
        instructions = json.loads(opencode_manifest.read_text()).get("instructions", [])
        if "rules/production-delivery-closure.md" not in instructions:
            failures.append(".opencode/config.json: missing production delivery rule")
    else:
        failures.append("missing .opencode/config.json")

    return failures


def main() -> int:
    root = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).parent.parent).resolve()
    failures = validate(root)
    if failures:
        print("Intent-complete doctrine validation failed:", file=sys.stderr)
        for failure in failures:
            print(f"- {failure}", file=sys.stderr)
        return 1
    print("Intent-complete doctrine validation passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
