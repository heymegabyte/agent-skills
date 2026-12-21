#!/usr/bin/env bash
# Verify local Markdown submodules of numbered categories.
# Clean and drift reports exit 0 and 1. Invalid arguments or an incomplete
# inventory exit 2 without a partial JSON report.
set -euo pipefail

if (($# > 1)) || { (($# == 1)) && [[ "$1" != --json ]]; }; then
  printf '%s\n' 'Usage: bash bin/check-skill-submodules.sh [--json]' >&2
  exit 2
fi

unset CDPATH
cd -P -- "$(dirname -- "${BASH_SOURCE[0]}")/.." || exit 2

META=""
if (($# == 1)); then
  # shellcheck source-path=SCRIPTDIR source=lib/emit-json.sh
  . "$PWD/bin/lib/emit-json.sh"
  META_TS=$(emit_iso_ts)
  META_GIT_SHA=$(emit_git_sha "$PWD")
  META_BLOCK=$(emit_meta_block "$PWD" "$META_TS" "$META_GIT_SHA" "default")
  META="{$META_BLOCK}"
fi
exec python3 -B bin/lib/skill_audit.py submodules "$META"
