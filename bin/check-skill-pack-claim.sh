#!/usr/bin/env bash
# check-skill-pack-claim.sh — verify each [0-9][0-9]-*/SKILL.md frontmatter
# `pack:` declaration matches an actual `_packs/<name>.yml` file AND the pack
# file lists the skill dir. Parallels check-pack-frontmatter.sh but for
# skill-dirs instead of rules.
#
# Per rules/audit-arc-maturity-ladder.md — Steps 1 + 2 (Detect + Surface).
# Promote to hard gate after ≥90 days OR ≥15 passes stable.
#
# Usage:
#   bash ~/.agentskills/bin/check-skill-pack-claim.sh [--json]
#
# --json: uniform envelope per rules/uniform-json-output.md (12th caller of
#         bin/lib/emit-json.sh).

set -uo pipefail

JSON=0
for arg in "$@"; do
  case "$arg" in
    --json) JSON=1 ;;
  esac
done

SKILLS_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$SKILLS_ROOT" || exit 1

# shellcheck source=lib/emit-json.sh
. "$SKILLS_ROOT/bin/lib/emit-json.sh"

META=""
if [ "$JSON" = "1" ]; then
  META_TS=$(emit_iso_ts)
  META_GIT_SHA=$(emit_git_sha "$SKILLS_ROOT")
  META="{$(emit_meta_block "$SKILLS_ROOT" "$META_TS" "$META_GIT_SHA" "default")}"
fi
exec python3 -B bin/lib/skill_audit.py pack-claim "$META"
