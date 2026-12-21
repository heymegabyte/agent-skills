#!/usr/bin/env bash
# bin/verify-change-ownership.sh — runtime verification of the OpenSpec change-ownership workflow (§7).
#
# Classifies every check as STATIC (file/validator), RUNTIME (executed here), or LIMITED (needs a live
# agent/host, reported honestly — never faked). Exit 0 only when all STATIC + RUNTIME checks pass.
# Read-only + idempotent (the idempotency probe uses a disposable tmp dir). Canonical: rules/openspec-change-ownership.md
set -uo pipefail
REPO="$(CDPATH='' cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)" || exit 1
CDPATH='' cd "$REPO" || exit 1
if [ -f "$HOME/.claude/hooks/style.sh" ]; then . "$HOME/.claude/hooks/style.sh" || true; fi
if ! command -v emdash_log >/dev/null 2>&1; then
  emdash_log() { printf '%s\n' "$*"; }
  emdash_success() { printf '✓ %s\n' "$*"; }
  emdash_warn() { printf '! %s\n' "$*" >&2; }
  emdash_error() { printf '✗ %s\n' "$*" >&2; }
  emdash_header() { printf '\n=== %s ===\n' "$*"; }
fi
PASS=0
FAIL=0
LIMITED=0
ok() {
  PASS=$((PASS + 1))
  emdash_success "$1"
}
no() {
  FAIL=$((FAIL + 1))
  emdash_error "$1"
}
lim() {
  LIMITED=$((LIMITED + 1))
  emdash_warn "LIMITED — $1"
}

CHANGES="agent-change-ownership-policy change-ownership-atomic-dispatcher agent-ownership-checkpoint-hooks change-ownership-verification-suite openspec-four-agent-global-integration"
export OPENSPEC_TELEMETRY=0
emdash_header "change-ownership workflow verification (§7)"

# Installed files can contain provider-specific instructions outside the shared policy.
if node bin/verify-provider-ownership.mjs; then
  ok "[STATIC] installed ownership policy and checkpoint commands match"
  ok "[RUNTIME] fleet instruction sync verified twice under an isolated home"
else
  no "ownership policy, hook or instruction sync verification failed"
fi

[ -s rules/openspec-change-ownership.md ] && ok "[STATIC] canonical rule present" || no "[STATIC] canonical rule missing"
if node bin/audit-crosslinks.mjs --ci >/dev/null; then
  ok "[STATIC] cross-links resolve"
else
  no "[STATIC] broken cross-links or audit failure"
fi

# Keep concurrent runs independent. Require actual test evidence as well as exit zero.
if report=$(node bin/change-ownership.test.mjs 2>&1) && grep -Eq '^change-ownership.test: [1-9][0-9]* passed, 0 failed$' <<<"$report"; then
  ok "[RUNTIME] ownership claims and handoff"
else
  no "[RUNTIME] ownership test failed or missing summary"
fi

# RUNTIME — OpenSpec artifacts validate --strict.
emdash_log "[RUNTIME] openspec validate --strict (workflow changes)"
for ch in $CHANGES; do
  if openspec validate "$ch" --strict >/dev/null 2>&1; then ok "  $ch"; else no "  $ch invalid"; fi
done

# Treat size as a structural check only.
for ch in $CHANGES; do
  f="openspec/changes/$ch/proposal.md"
  if [ -f "$f" ] && b=$(wc -c <"$f") && [ "$b" -gt 400 ]; then
    ok "[STATIC] $ch proposal exceeds 400 bytes"
  else
    no "[STATIC] $ch missing or short proposal"
  fi
done

# Inspect one snapshot. Status alone cannot prove that two changes are unrelated.
if snapshot=$(openspec list --json | python3 -c '
import json, sys
changes = json.load(sys.stdin)["changes"]
complete = {c["name"] for c in changes if c["status"] == "complete"}
pending = {c["name"] for c in changes if c["status"] in ("in-progress", "no-tasks")}
print("observed" if complete and pending - complete else "unavailable")
'); then
  if [ "$snapshot" = observed ]; then
    ok "[RUNTIME] completed and unfinished changes coexist"
  else
    lim "completed and unfinished change status inconclusive"
  fi
else
  no "[RUNTIME] unable to read OpenSpec change status"
fi

lim "live session loading and multi-agent behavior require separate runtime evidence"
lim "instruction projection excludes skill installation, hook execution and remote distribution"

emdash_header "summary"
emdash_log "PASS=$PASS  FAIL=$FAIL  LIMITED=$LIMITED (reported)"
if [ "$FAIL" = 0 ]; then
  emdash_success "all STATIC + RUNTIME checks passed"
  exit 0
else
  emdash_error "$FAIL check(s) failed"
  exit 1
fi
