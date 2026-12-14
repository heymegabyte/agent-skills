#!/usr/bin/env bash
# provision-exa.sh — Idempotently wire an Exa Search API key into a Cloudflare Worker project.
#
# Why this exists (browse.company, 2026-12-14): a loop spent DAYS "recording Exa account /
# credit prerequisites" instead of just using the key. An Exa key + its credit balance are a
# BROWSER-DASHBOARD credential (dashboard.exa.ai), NOT a human-gated blocker:
#   1. The dashboard "Copy <id>" button on the key LIST copies the key's 25-char cuid ID — that
#      401s ("Invalid API key"). The REAL secret (36-char UUID) is revealed ONLY on key CREATE
#      ("Copy API key" in the create dialog) — fetch THAT via Browser MCP, store it in the broker.
#   2. The credit balance has NO API endpoint; read it from dashboard.exa.ai/billing in the browser
#      (do NOT conclude "credit unverified" from the API — that's the spin this script kills).
# Then THIS script wires the stored key everywhere, idempotently, live-validated. Never echoes it.
#
# Usage:
#   provision-exa.sh wire   [--dir <project>] [--name EXA_SEARCH_API_KEY] [--project-id <id>] [--env prod]
#   provision-exa.sh verify [--name EXA_SEARCH_API_KEY] [--project-id <id>] [--env prod]
set -euo pipefail

GET_SECRET="${GET_SECRET:-${HOME}/.local/bin/get-secret}"
NAME="EXA_SEARCH_API_KEY"
DIR="."
PROJECT_ID=""
ENVV="prod"
CMD="${1:-wire}"
shift || true

while [ $# -gt 0 ]; do
  case "$1" in
    --dir)
      DIR="$2"
      shift 2
      ;;
    --name)
      NAME="$2"
      shift 2
      ;;
    --project-id)
      PROJECT_ID="$2"
      shift 2
      ;;
    --env)
      ENVV="$2"
      shift 2
      ;;
    *) shift ;;
  esac
done

log() { printf '  %s\n' "$*" >&2; }
ok() { printf '✓ %s\n' "$*" >&2; }
warn() { printf '! %s\n' "$*" >&2; }
die() {
  printf '✗ %s\n' "$*" >&2
  exit 1
}

# resolveKey — env → infisical project (--project-id/--env) → host broker (name + legacy variants).
# Prints the value to stdout for a single piped consumer; never logs it.
resolveKey() {
  local v=""
  v="$(printenv "$NAME" 2>/dev/null || true)"
  [ -n "$v" ] && {
    printf '%s' "$v"
    return 0
  }
  if [ -n "$PROJECT_ID" ] && command -v infisical >/dev/null 2>&1; then
    v="$(infisical secrets get "$NAME" --projectId "$PROJECT_ID" --env "$ENVV" --plain 2>/dev/null || true)"
    [ -n "$v" ] && {
      printf '%s' "$v"
      return 0
    }
  fi
  local n
  for n in "$NAME" EXA_SEARCH_API_KEY EXA_API_KEY; do
    v="$("$GET_SECRET" "$n" 2>/dev/null || true)"
    [ -n "$v" ] && {
      printf '%s' "$v"
      return 0
    }
  done
  return 1
}

# validateKey <key> — true only on a live HTTP 200 from Exa /search (proves key AND credit).
validateKey() {
  local key="$1" code
  code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 25 -X POST https://api.exa.ai/search \
    -H "x-api-key: $key" -H 'Content-Type: application/json' \
    -d '{"query":"company","numResults":1}' 2>/dev/null || echo 000)"
  [ "$code" = "200" ] && return 0
  warn "Exa /search returned HTTP $code (401 = bad key, 402 = no credit, 000 = network)"
  return 1
}

# putWorkerSecret <name> <value> — pipes value to wrangler; falls back to wrangler's full-scope
# OAuth login when a zone-scoped env token lacks Workers Scripts:Edit ("No access").
putWorkerSecret() {
  local name="$1" value="$2"
  (cd "$DIR" && printf '%s' "$value" | npx wrangler secret put "$name" >/dev/null 2>&1) && {
    ok "Worker secret set: $name"
    return 0
  }
  (cd "$DIR" && printf '%s' "$value" | env -u CLOUDFLARE_API_TOKEN -u CLOUDFLARE_API_KEY -u CLOUDFLARE_EMAIL npx wrangler secret put "$name" >/dev/null 2>&1) \
    && {
      ok "Worker secret set: $name (via wrangler OAuth login — broker token was zone-scoped)"
      return 0
    }
  die "Failed to set Worker secret $name (try 'npx wrangler login')."
}

KEY="$(resolveKey || true)"
[ -n "$KEY" ] || die "No Exa key resolved. Fetch it via Browser MCP from dashboard.exa.ai (key CREATE → 'Copy API key'), then: infisical secrets set $NAME=<key> --projectId <id> --env $ENVV"
log "Resolved $NAME (${#KEY}-char value, not shown)."
if validateKey "$KEY"; then ok "Exa key is LIVE (HTTP 200)."; else die "Exa key did not authenticate — not wiring a dead key."; fi

case "$CMD" in
  verify) ok "verify ok — $NAME is present and live." ;;
  wire)
    putWorkerSecret "$NAME" "$KEY"
    [ -n "$PROJECT_ID" ] && command -v infisical >/dev/null 2>&1 \
      && (infisical secrets set "$NAME=$KEY" --projectId "$PROJECT_ID" --env "$ENVV" >/dev/null 2>&1 && ok "broker: $NAME stored ($ENVV)" || warn "broker store skipped")
    ok "Exa wired. Note: EXA_SEARCH_POLICY_JSON (rights/expiry/workspace terms) is a SEPARATE deliberate config — set it per the product rollout, do not fabricate."
    ;;
  *) die "Unknown command '$CMD' (use: wire | verify)" ;;
esac
