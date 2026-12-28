#!/usr/bin/env bash
# Check numbered categories for name and description plus local priority and pack.
# Completed scans exit 0 for clean or 1 for drift. Invalid invocations and
# incomplete catalogs exit 2 without publishing a partial JSON report.

set -euo pipefail

if (($# > 1)) || { (($# == 1)) && [[ "$1" != --json ]]; }; then
  printf '%s\n' 'Usage: bash bin/check-skill-required-fields.sh [--json]' >&2
  exit 2
fi

# Resolve from the script even when the caller has configured directory search.
unset CDPATH GLOBIGNORE
cd -P -- "$(dirname -- "${BASH_SOURCE[0]}")/.." || exit 2
SKILLS_ROOT=$PWD

# The shared parser discovers existing SKILL.md files. Check category coverage
# first so absent manifests and links cannot silently change the denominator.
shopt -s nullglob
categories=0
for category in [0-9][0-9]-*; do
  [[ -d "$category" || -L "$category" ]] || continue
  manifest="$category/SKILL.md"
  if [[ -L "$category" || -L "$manifest" || ! -f "$manifest" || ! -r "$manifest" ]]; then
    printf 'Expected a readable local file at %s\n' "$manifest" >&2
    exit 2
  fi
  categories=$((categories + 1))
done
if ((categories == 0)); then
  printf '%s\n' 'No numbered skill categories found' >&2
  exit 2
fi

META=""
if (($# == 1)); then
  # shellcheck source-path=SCRIPTDIR source=lib/emit-json.sh
  . "$SKILLS_ROOT/bin/lib/emit-json.sh"
  META_TS=$(emit_iso_ts)
  META_GIT_SHA=$(emit_git_sha "$SKILLS_ROOT")
  META="{$(emit_meta_block "$SKILLS_ROOT" "$META_TS" "$META_GIT_SHA" "default")}"
fi
exec python3 -B bin/lib/skill_audit.py required-fields "$META"
