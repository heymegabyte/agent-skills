#!/usr/bin/env bash
# check-pack-frontmatter.sh — verify each rule's frontmatter `pack:` declaration
# matches an actual `_packs/*.yml` membership. Catches the pass-66-class drift
# where the rule claims pack X but pack X doesn't list it (or doesn't exist).
#
# Shares the release parser with scripts/validate-packs.mjs.
#
# Usage:
#   bash ~/.agentskills/bin/check-pack-frontmatter.sh [--json]
#
# --json: uniform envelope per rules/uniform-json-output.md (8th caller of
#         bin/lib/emit-json.sh).

set -euo pipefail

JSON=0
if [[ $# == 1 && $1 == --json ]]; then
  JSON=1
elif [[ $# != 0 ]]; then
  printf 'Usage: %s [--json]\n' "$0" >&2
  exit 2
fi

unset CDPATH
SKILLS_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
cd "$SKILLS_ROOT"
META_BLOCK=
if [[ $JSON == 1 ]]; then
  # shellcheck source-path=SCRIPTDIR source=lib/emit-json.sh
  . "$SKILLS_ROOT/bin/lib/emit-json.sh"
  META_TS=$(emit_iso_ts)
  META_GIT_SHA=$(emit_git_sha "$SKILLS_ROOT")
  META_BLOCK=$(emit_meta_block "$SKILLS_ROOT" "$META_TS" "$META_GIT_SHA" "default")
fi

RESULT=$(python3 -B bin/lib/pack_contract.py claims)
python3 -B -c '
import json
import sys

try:
    report = json.load(sys.stdin)
    drift = report["drift"]
    rules, packs, skipped = (report[key] for key in ("total_rules", "total_packs", "skipped"))
    if not isinstance(drift, list) or not all(type(n) is int and n >= 0 for n in (rules, packs, skipped)):
        raise ValueError
    if not packs or len(drift) > rules:
        raise ValueError
    if sys.argv[1] == "1":
        meta = json.loads("{" + sys.argv[2] + "}")["meta"]
        if not all(isinstance(meta[key], str) and meta[key] for key in ("repo", "generated_at", "git_sha")):
            raise ValueError
except (ValueError, TypeError, KeyError):
    sys.exit("Invalid pack claims report or metadata")

failed = len(drift)
status = int(bool(failed))
if sys.argv[1] == "1":
    summary = {
        "total_rules": rules,
        "total_packs": packs,
        "drift_count": failed,
        "pass": rules - failed,
        "fail": failed,
        "skip": skipped,
        "exit": status,
    }
    print(json.dumps({"meta": meta, "drift": drift, "summary": summary}))
else:
    print("▸ Checking rule frontmatter pack: claims vs _packs/*.yml membership...", file=sys.stderr)
    print(f"  Rules with pack: frontmatter: {rules} · Total pack files: {packs}", file=sys.stderr)
    for item in drift:
        rule, claimed = item["rule"], item["claimed_pack"]
        actual = ", ".join(item["actual_packs"]) or "NONE"
        print(f"  ✗ {rule:<40s} claimed→{claimed:<10s} actual→{actual}", file=sys.stderr)
    print(f"\n━━━ SUMMARY: {rules} total rules · {failed} drift", file=sys.stderr)
    if failed:
        print(
            "✗ frontmatter-pack drift detected — fix the rule frontmatter or add it to the claimed pack",
            file=sys.stderr,
        )
    else:
        print("✓ all rule frontmatter pack: claims match _packs/*.yml membership", file=sys.stderr)
sys.exit(status)
' "$JSON" "$META_BLOCK" <<<"$RESULT"
