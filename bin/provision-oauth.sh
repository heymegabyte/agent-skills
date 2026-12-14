#!/usr/bin/env bash
# provision-oauth.sh — Automate OAuth sign-in provisioning for Cloudflare Worker projects.
#
# Reality (verified 2026): NEITHER Google NOR GitHub exposes a public API to CREATE a
# "Sign in with …" web OAuth client. Google is Console-only under the Google Auth Platform
# (`gcloud iam oauth-clients` is Workforce-Identity-Federation only; service accounts are
# machine-to-machine, not user sign-in). GitHub OAuth Apps have no creation API either.
#
# So the client itself is minted ONCE. This tool automates EVERYTHING else — the repeatable,
# boring, error-prone parts — so adding Google+GitHub sign-in to *any* project becomes one
# command: it resolves the shared estate OAuth credentials from the secret broker, writes them
# into the project's Worker secrets with wrangler, and verifies the live endpoints 302 to the
# provider. Mint-once → reuse-everywhere is the estate pattern (one shared client, many
# redirect URIs) because it eliminates per-project credential generation entirely.
#
# Usage:
#   provision-oauth.sh wire      [--dir <project>] [--domain <d>]   # shared estate creds → Worker secrets → verify
#   provision-oauth.sh set <google|github> --id <X> --secret <Y> [--shared] [--dir <p>]
#   provision-oauth.sh verify    [--dir <p>] [--domain <d>]         # curl the live /api/auth/* endpoints
#   provision-oauth.sh checklist [--domain <d>]                     # print the ONE-TIME Console steps + redirect URIs
#
# Shared-estate secret names (in get-secret): GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET,
#   GITHUB_OAUTH_CLIENT_ID, GITHUB_OAUTH_CLIENT_SECRET. Mapped → Worker secrets the apps expect:
#   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET.
set -euo pipefail

# shellcheck source=/dev/null
source "${HOME}/.claude/hooks/style.sh" 2>/dev/null || true
GET_SECRET="${GET_SECRET:-${HOME}/.local/bin/get-secret}"
REAL_UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36"

log() { if command -v emdash_log >/dev/null 2>&1; then emdash_log "$1" "${2:-info}"; else printf '  %s\n' "$1" >&2; fi; }
ok() { if command -v emdash_success >/dev/null 2>&1; then emdash_success "$1"; else printf '✓ %s\n' "$1" >&2; fi; }
warn() { if command -v emdash_warn >/dev/null 2>&1; then emdash_warn "$1"; else printf '⚠ %s\n' "$1" >&2; fi; }
die() {
  if command -v emdash_error >/dev/null 2>&1; then emdash_error "$1"; else printf '✗ %s\n' "$1" >&2; fi
  exit 1
}
section() { if command -v emdash_header >/dev/null 2>&1; then emdash_header "$1"; else printf '\n== %s ==\n' "$1" >&2; fi; }

secretExists() { "$GET_SECRET" --exists "$1" >/dev/null 2>&1; }
getSecret() { "$GET_SECRET" "$1" 2>/dev/null; }

# Resolve the project domain: --domain → wrangler.toml route pattern → APP_URL host → folder name.
resolveDomain() {
  local dir="$1" explicit="$2"
  if [ -n "$explicit" ]; then
    printf '%s' "$explicit"
    return
  fi
  local toml="$dir/wrangler.toml"
  if [ -f "$toml" ]; then
    local pat
    pat="$(grep -oE 'pattern[[:space:]]*=[[:space:]]*"[^"]+"' "$toml" | head -1 | sed -E 's/.*"([^"]+)".*/\1/')"
    [ -n "$pat" ] && {
      printf '%s' "$pat"
      return
    }
    local app
    app="$(grep -oE 'APP_URL[[:space:]]*=[[:space:]]*"https?://[^"]+"' "$toml" | head -1 | sed -E 's#.*https?://([^/"]+).*#\1#')"
    [ -n "$app" ] && {
      printf '%s' "$app"
      return
    }
  fi
  basename "$dir"
}

ensureCfAuth() {
  if [ -z "${CLOUDFLARE_API_TOKEN:-}" ] && secretExists CF_API_TOKEN; then
    CLOUDFLARE_API_TOKEN="$(getSecret CF_API_TOKEN)"
    export CLOUDFLARE_API_TOKEN
  fi
  if [ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ] && secretExists CLOUDFLARE_ACCOUNT_ID; then
    CLOUDFLARE_ACCOUNT_ID="$(getSecret CLOUDFLARE_ACCOUNT_ID)"
    export CLOUDFLARE_ACCOUNT_ID
  fi
  [ -n "${CLOUDFLARE_API_TOKEN:-}" ] || warn "No CF_API_TOKEN in the broker — 'wrangler secret put' may prompt for 'wrangler login'."
}

# putWorkerSecret <WORKER_SECRET_NAME> <value>  (value piped, never echoed)
putWorkerSecret() {
  local name="$1" value="$2"
  [ -n "$value" ] || {
    warn "skip $name (empty value)"
    return 1
  }
  if printf '%s' "$value" | npx wrangler secret put "$name" >/dev/null 2>&1; then
    ok "Worker secret set: $name (${#value}-char value, not shown)"
    return 0
  fi
  # The broker CLOUDFLARE_API_TOKEN is usually ZONE-scoped (no Workers Scripts:Edit) → a Worker
  # secret put fails with "No access to the specified resource". wrangler's OWN OAuth login token
  # (~/.wrangler/config/default.toml, from `wrangler login`) has full account scope, but the env
  # token OVERRIDES it. Retry with the env token unset so wrangler falls back to its OAuth login.
  if [ -n "${CLOUDFLARE_API_TOKEN:-}" ]; then
    if printf '%s' "$value" | env -u CLOUDFLARE_API_TOKEN -u CLOUDFLARE_API_KEY -u CLOUDFLARE_EMAIL npx wrangler secret put "$name" >/dev/null 2>&1; then
      ok "Worker secret set: $name (via wrangler OAuth login — broker token was zone-scoped)"
      return 0
    fi
  fi
  die "Failed to set Worker secret $name (check CF auth + project dir; try 'npx wrangler login')."
}

# wire <dir> <domain> — map shared estate creds → the Worker secrets the apps expect.
cmdWire() {
  local dir="$1" domain="$2"
  section "Wire shared estate OAuth creds → $domain"
  ensureCfAuth
  local gid gsec hid hsec wired=0
  if secretExists GOOGLE_OAUTH_CLIENT_ID && secretExists GOOGLE_OAUTH_CLIENT_SECRET; then
    gid="$(getSecret GOOGLE_OAUTH_CLIENT_ID)"
    gsec="$(getSecret GOOGLE_OAUTH_CLIENT_SECRET)"
    (cd "$dir" && putWorkerSecret GOOGLE_CLIENT_ID "$gid" && putWorkerSecret GOOGLE_CLIENT_SECRET "$gsec") && wired=1
    log "Add this Google redirect URI to the shared client → https://$domain/api/auth/google/callback"
  else
    warn "No shared Google creds (GOOGLE_OAUTH_CLIENT_ID/_SECRET) in the broker. Run: provision-oauth.sh checklist --domain $domain"
  fi
  if secretExists GITHUB_OAUTH_CLIENT_ID && secretExists GITHUB_OAUTH_CLIENT_SECRET; then
    hid="$(getSecret GITHUB_OAUTH_CLIENT_ID)"
    hsec="$(getSecret GITHUB_OAUTH_CLIENT_SECRET)"
    (cd "$dir" && putWorkerSecret GITHUB_CLIENT_ID "$hid" && putWorkerSecret GITHUB_CLIENT_SECRET "$hsec") && wired=1
    log "GitHub OAuth App callback URL → https://$domain/api/auth/github/callback"
  else
    warn "No shared GitHub creds (GITHUB_OAUTH_CLIENT_ID/_SECRET) in the broker."
  fi
  if [ "$wired" = 1 ]; then
    log "Secrets are live immediately — no redeploy needed."
    cmdVerify "$dir" "$domain" || true
  else
    die "Nothing wired — mint the shared estate client(s) once, then re-run. See: provision-oauth.sh checklist"
  fi
}

# set <google|github> --id --secret [--shared] — persist + wire a specific client.
cmdSet() {
  local provider="$1" dir="$2" id="$3" secret="$4" shared="$5" domain="$6"
  [ -n "$id" ] && [ -n "$secret" ] || die "set requires --id and --secret"
  section "Set $provider OAuth creds"
  ensureCfAuth
  local upper
  upper="$(printf '%s' "$provider" | tr '[:lower:]' '[:upper:]')"
  if [ "$shared" = 1 ]; then
    if command -v infisical >/dev/null 2>&1 \
      && infisical secrets set "${upper}_OAUTH_CLIENT_ID=$id" "${upper}_OAUTH_CLIENT_SECRET=$secret" --env prod >/dev/null 2>&1; then
      ok "Persisted shared estate creds to the broker (${upper}_OAUTH_CLIENT_ID/_SECRET)"
    else
      warn "Persist ${upper}_OAUTH_CLIENT_ID/_SECRET to the broker manually (infisical absent or write failed) for reuse."
    fi
  fi
  (cd "$dir" && putWorkerSecret "${upper}_CLIENT_ID" "$id" && putWorkerSecret "${upper}_CLIENT_SECRET" "$secret")
  log "Register redirect/callback → https://$domain/api/auth/${provider}/callback"
  cmdVerify "$dir" "$domain"
}

# verify <dir> <domain> — the live endpoints must 302 to the provider when configured.
cmdVerify() {
  local dir="$1" domain="$2"
  section "Verify live sign-in endpoints — $domain"
  local base="https://$domain" loc rc=0
  for p in google github; do
    loc="$(curl -sI -A "$REAL_UA" "$base/api/auth/$p?next=%2F" | awk 'tolower($1)=="location:"{print $2}' | tr -d '\r' | head -1)"
    case "$loc" in
      *accounts.google.com* | *github.com/login/oauth*) ok "$p: 302 → provider (configured ✓)" ;;
      *"$p"_unconfigured* | *unconfigured*)
        warn "$p: 302 → *_unconfigured (secrets missing — wire them)"
        rc=1
        ;;
      "")
        warn "$p: no redirect (endpoint missing? check run_worker_first)"
        rc=1
        ;;
      *)
        warn "$p: 302 → $loc"
        rc=1
        ;;
    esac
  done
  return "$rc"
}

cmdChecklist() {
  local domain="$1"
  section "One-time OAuth client creation (no API exists — Console/Settings only)"
  cat >&2 <<EOF

GOOGLE  (per-brand branded consent, or create ONE shared estate client to reuse everywhere)
  1. https://console.cloud.google.com/auth/clients   (Google Auth Platform → Clients → Create client)
  2. Application type: Web application
  3. Authorized redirect URI:  https://$domain/api/auth/google/callback
  4. Consent screen (Branding/Audience): app name + support email; scopes openid + email + profile
     (+ .../auth/drive.file if the app uses Google Drive). Publish or add yourself as a test user.
  5. Copy the Client ID + Client Secret (secret shown ONCE).
  6. Persist as the SHARED estate client (reuse for every future project):
       provision-oauth.sh set google --id <ID> --secret <SECRET> --shared --domain $domain
     …or just wire THIS project:
       provision-oauth.sh set google --id <ID> --secret <SECRET> --domain $domain

GITHUB
  1. https://github.com/settings/applications/new
  2. Homepage URL:            https://$domain
  3. Authorization callback:  https://$domain/api/auth/github/callback
  4. Register → copy Client ID → Generate a client secret.
  5. provision-oauth.sh set github --id <ID> --secret <SECRET> [--shared] --domain $domain

REUSE PATTERN: one shared Google client can hold MANY redirect URIs. Mint it ONCE, store with
--shared, then every new project is a single 'provision-oauth.sh wire' + adding its callback URI
to the shared client (step 3). That removes per-project credential generation entirely.
EOF
}

main() {
  local cmd="${1:-}"
  shift || true
  local dir="$PWD" domain="" id="" secret="" shared=0 provider=""
  # First positional after a subcommand may be the provider (for 'set').
  case "$cmd" in set)
    provider="${1:-}"
    [ -n "$provider" ] && shift || true
    ;;
  esac
  while [ $# -gt 0 ]; do
    case "$1" in
      --dir)
        dir="$2"
        shift 2
        ;;
      --domain)
        domain="$2"
        shift 2
        ;;
      --id)
        id="$2"
        shift 2
        ;;
      --secret)
        secret="$2"
        shift 2
        ;;
      --shared)
        shared=1
        shift
        ;;
      *) shift ;;
    esac
  done
  [ -d "$dir" ] || die "project dir not found: $dir"
  domain="$(resolveDomain "$dir" "$domain")"
  case "$cmd" in
    wire) cmdWire "$dir" "$domain" ;;
    set)
      [ "$provider" = google ] || [ "$provider" = github ] || die "set <google|github>"
      cmdSet "$provider" "$dir" "$id" "$secret" "$shared" "$domain"
      ;;
    verify) cmdVerify "$dir" "$domain" ;;
    checklist) cmdChecklist "$domain" ;;
    "" | -h | --help | help)
      grep -E '^#( |$)' "$0" | sed -E 's/^# ?//' | head -28 >&2
      ;;
    *) die "unknown command: $cmd (wire|set|verify|checklist)" ;;
  esac
}

main "$@"
