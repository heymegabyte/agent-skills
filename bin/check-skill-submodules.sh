#!/usr/bin/env bash
# check-skill-submodules.sh — verify each [0-9][0-9]-*/SKILL.md frontmatter
# `submodules:` list points to files that actually exist in the skill dir.
#
# Parallels publish.yml's "Check SKILL.md submodule alignment" step but as a
# uniform-JSON bin script for local pre-commit visibility. Follows the
# codified maturity ladder (rules/audit-arc-maturity-ladder.md) Steps 1+2.
#
# Usage:
#   bash ~/.agentskills/bin/check-skill-submodules.sh [--json]
#
# --json: uniform envelope per rules/uniform-json-output.md (13th caller of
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
exec python3 -B bin/lib/skill_audit.py submodules "$META"
