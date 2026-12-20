#!/usr/bin/env bash
# check-semgrep-rules.sh — advisory: validate the custom Semgrep rule kit
# (semgrep-rules/theme-tools) against its ruleid/ok fixtures on every lint-all
# run, so the goal's "Run custom Semgrep locally and in CI" is durably WIRED
# into the estate check runner (lint-all is "CI"; Actions are disabled by
# default) instead of only ad-hoc. Fast fixture self-test only — the full
# report-only repo scan stays a separate deep audit (300s-CI-target discipline).
#
# Semgrep-absent is a CLEAN advisory SKIP (exit 0, no drift) — never a failure —
# because semgrep is a standalone tool not present on every machine.
#
# Per rules/audit-arc-maturity-ladder.md Steps 1+2 (Detect + Surface): enters as
# soft-info only. INFO sections never change lint-all's hard exit, so this can
# never block a commit. Promote to a hard gate only after ≥90 days / ≥15 passes.
#
# Usage: bash ~/.agentskills/bin/check-semgrep-rules.sh [--json]
#   --json: uniform envelope per rules/uniform-json-output.md (emit-json.sh caller).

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

VERIFY="$SKILLS_ROOT/semgrep-rules/theme-tools/verify.sh"
drift_rows=""
exitcode=0
note="all custom Semgrep rules validate against their ruleid/ok fixtures"

if [ ! -f "$VERIFY" ]; then
  note="semgrep-rules/theme-tools/verify.sh absent — nothing to validate (skip)"
elif ! command -v semgrep >/dev/null 2>&1; then
  note="semgrep not installed — advisory skip (rules unvalidated this run)"
else
  out="$(bash "$VERIFY" 2>&1)"
  vc=$?
  if [ "$vc" -ne 0 ] && [ "$vc" -ne 127 ]; then
    exitcode=1
    msg="$(printf '%s' "$out" | grep -iE 'FAIL|did not match' | head -1)"
    [ -z "$msg" ] && msg="verify.sh exited $vc"
    drift_rows="{\"status\":\"drift\",\"check\":\"semgrep-fixtures\",\"detail\":\"$(json_escape "$msg")\"}"
  fi
fi

if [ "$JSON" = "1" ]; then
  META_TS=$(emit_iso_ts)
  META_GIT_SHA=$(emit_git_sha "$SKILLS_ROOT")
  # emit_meta_block already returns the "meta":{...} key+object; merge it directly.
  META_BLOCK=$(emit_meta_block "$SKILLS_ROOT" "$META_TS" "$META_GIT_SHA" "default")
  printf '{%s,"drift":[%s],"summary":{"note":"%s","exit":%d}}\n' \
    "$META_BLOCK" "$drift_rows" "$(json_escape "$note")" "$exitcode"
else
  echo "semgrep-rules: ${note} (exit ${exitcode})"
fi

exit "$exitcode"
