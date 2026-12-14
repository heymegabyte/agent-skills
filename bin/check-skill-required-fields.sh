#!/usr/bin/env bash
# check-skill-required-fields.sh — verify every [0-9][0-9]-*/SKILL.md has the
# 4 required frontmatter fields: name, description, priority, pack.
#
# Catches the "added a new skill dir but forgot required metadata" class.
# Without these, the skill router can't classify the skill correctly.
#
# Per rules/audit-arc-maturity-ladder.md — this is steps 1+2 of the ladder
# (Detect + Surface). Promote to hard gate after ≥90 days OR ≥15 passes stable.
#
# Usage:
#   bash ~/.agentskills/bin/check-skill-required-fields.sh [--json]
#
# --json: uniform envelope per rules/uniform-json-output.md (11th caller of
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
exec python3 -B bin/lib/skill_audit.py required-fields "$META"
