#!/usr/bin/env bash
# provision-oauth.sh — Automate OAuth sign-in provisioning for Cloudflare Worker projects.
#
# For Workers with /api/auth/<provider> and /api/auth/<provider>/callback.
# Post Vision supports checklist only. Its native sync owns delivery.
# Confirm the app's route contract, operator, consent brand and credential scope first.
# See rules/oauth-client-provisioning.md for staged activation and full login checks.
# Node.js and curl verify the first redirect only. Each secret put can deploy a version.
# Never retry an ambiguous write without checking the serving version.
# Use --wrangler-login to select local Wrangler authentication before the first write.
#
# Usage:
#   provision-oauth.sh wire      [--dir <project>] [--domain <d>]   # shared estate creds → Worker secrets → verify
#   provision-oauth.sh set <google|github> --id <X> --secret-stdin [--shared] [--dir <p>]
#   provision-oauth.sh verify    [--dir <p>] [--domain <d>]         # curl the live /api/auth/* endpoints
#   provision-oauth.sh checklist [--domain <d>]                     # print the ONE-TIME Console steps + redirect URIs
#
# Shared-estate secret names (in get-secret): GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET,
#   GITHUB_OAUTH_CLIENT_ID, GITHUB_OAUTH_CLIENT_SECRET. Mapped → Worker secrets the apps expect:
#   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET.
set +x
set -euo pipefail

if [ -r "$HOME/.claude/hooks/style.sh" ]; then
  # shellcheck source=/dev/null
  source "$HOME/.claude/hooks/style.sh" 2>/dev/null || true
fi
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
    local host
    host="$(sed -nE '/^[[:space:]]*#/d; s/^[^#]*pattern[[:space:]]*=[[:space:]]*"(https?:\/\/)?([^/"]+).*/\2/p' "$toml" | sed -n '1p')"
    if [ -z "$host" ]; then
      host="$(sed -nE 's/^[[:space:]]*APP_URL[[:space:]]*=[[:space:]]*"https?:\/\/([^/"]+).*/\1/p' "$toml" | sed -n '1p')"
    fi
    if [ -n "$host" ]; then
      printf '%s' "$host"
      return
    fi
  fi
  basename "$dir"
}

# These are independent stop signals, never proof that a different target is authorized.
usesPostVisionSync() {
  local dir="$1" host="$2" config found=0
  case "$(printf '%s' "$host" | tr '[:upper:]' '[:lower:]')" in
    post.vision | www.post.vision) return 0 ;;
  esac
  while [ -n "$dir" ] && [ "$dir" != / ]; do
    case "$(printf '%s' "${dir##*/}" | tr '[:upper:]' '[:lower:]')" in
      post.vision | www.post.vision | post-vision) return 0 ;;
    esac
    for config in "$dir"/wrangler.{jsonc,json,toml}; do
      [ -e "$config" ] || [ -L "$config" ] || continue
      found=1
      [ -f "$config" ] || die "Cannot verify local Worker configuration"
      if LC_ALL=C grep -Eiq '(^|[^[:alnum:]_.-])((www[.])?post[.]vision|post-vision)([^[:alnum:]_.-]|$)' "$config"; then
        return 0
      else
        [ "$?" = 1 ] || die "Cannot verify local Worker configuration"
      fi
    done
    # An independent Worker in a monorepo owns its own configuration.
    [ "$found" = 0 ] || break
    dir="${dir%/*}"
  done
  return 1
}

postVisionChecklist() {
  cat >&2 <<'GUIDE'
Post Vision LLC uses dedicated web sign-in clients. Confirm the registered callbacks.
Google  https://post.vision/api/auth/callback/google
GitHub  https://post.vision/api/auth/callback/github

Use Megabyte Labs → post.vision → Production → / in Infisical.
Confirm native sync cloudflare-workers-post-vision-prod through post-vision-workers
to Worker post-vision. Check automatic sync and deletion protection.
Verify the latest successful sync against source changes and the serving Worker.
Keep login disabled pending separate approval and end-to-end verification.
GUIDE
}

ensureCfAuth() {
  if [ "$wranglerLogin" = 1 ]; then
    unset CLOUDFLARE_API_TOKEN CLOUDFLARE_API_KEY CLOUDFLARE_EMAIL CF_API_TOKEN CF_API_KEY CF_EMAIL
  elif [ -z "${CLOUDFLARE_API_TOKEN:-}" ] && secretExists CF_API_TOKEN; then
    CLOUDFLARE_API_TOKEN="$(getSecret CF_API_TOKEN)"
    export CLOUDFLARE_API_TOKEN
  fi
  if [ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ] && secretExists CLOUDFLARE_ACCOUNT_ID; then
    CLOUDFLARE_ACCOUNT_ID="$(getSecret CLOUDFLARE_ACCOUNT_ID)"
    export CLOUDFLARE_ACCOUNT_ID
  fi
  if [ "$wranglerLogin" = 0 ] && [ -z "${CLOUDFLARE_API_TOKEN:-}" ]; then
    warn "No broker token selected. Wrangler will use its configured authentication."
  fi
}

# putWorkerSecret <WORKER_SECRET_NAME> <value>  (value piped, never echoed)
putWorkerSecret() {
  local name="$1" value="$2"
  [ -n "$value" ] || {
    warn "skip $name (empty value)"
    return 1
  }
  if printf '%s' "$value" | npx wrangler secret put "$name" >/dev/null 2>&1; then
    ok "Worker secret set: $name"
    return 0
  fi
  die "Worker write unverified for $name. Check the active version and account before retrying."
}

# wire <dir> <domain> — map shared estate creds → the Worker secrets the apps expect.
cmdWire() {
  local dir="$1" domain="$2"
  section "Wire shared estate OAuth creds → $domain"
  ensureCfAuth
  local gid="" gsec="" hid="" hsec=""
  local -a providers=()
  if secretExists GOOGLE_OAUTH_CLIENT_ID && secretExists GOOGLE_OAUTH_CLIENT_SECRET; then
    gid="$(getSecret GOOGLE_OAUTH_CLIENT_ID)"
    gsec="$(getSecret GOOGLE_OAUTH_CLIENT_SECRET)"
    [ -n "$gid" ] && [ -n "$gsec" ] || die "Empty Google credential"
  else
    warn "No shared Google creds (GOOGLE_OAUTH_CLIENT_ID/_SECRET) in the broker. Run: provision-oauth.sh checklist --domain $domain"
  fi
  if secretExists GITHUB_OAUTH_CLIENT_ID && secretExists GITHUB_OAUTH_CLIENT_SECRET; then
    hid="$(getSecret GITHUB_OAUTH_CLIENT_ID)"
    hsec="$(getSecret GITHUB_OAUTH_CLIENT_SECRET)"
    [ -n "$hid" ] && [ -n "$hsec" ] || die "Empty GitHub credential"
  else
    warn "No shared GitHub creds (GITHUB_OAUTH_CLIENT_ID/_SECRET) in the broker."
  fi
  [[ "$gid$gsec$hid$hsec" != *[[:space:]]* ]] || die "Invalid broker credential whitespace"
  if [ -n "$gid" ]; then
    (cd -- "$dir" && putWorkerSecret GOOGLE_CLIENT_ID "$gid" && putWorkerSecret GOOGLE_CLIENT_SECRET "$gsec") || die "Incomplete Google Worker provisioning"
    providers+=(google "$gid")
    log "Check the Google redirect URI https://$domain/api/auth/google/callback"
  fi
  if [ -n "$hid" ]; then
    (cd -- "$dir" && putWorkerSecret GITHUB_CLIENT_ID "$hid" && putWorkerSecret GITHUB_CLIENT_SECRET "$hsec") || die "Incomplete GitHub Worker provisioning"
    providers+=(github "$hid")
    log "Check the GitHub callback URL https://$domain/api/auth/github/callback"
  fi
  if [ "${#providers[@]}" -gt 0 ]; then
    cmdVerify "$domain" "${providers[@]}"
  else
    die "No complete broker pair found. Check credential scope and availability. See: provision-oauth.sh checklist"
  fi
}

# Keep credential values out of the broker process arguments.
persistShared() (
  local upper="$1" dir="$2" storedId storedSecret
  cd -- "$dir" || exit 1
  # Restrict unquoted dotenv values to a single literal token.
  [[ $3 =~ ^[a-zA-Z0-9._~+/=-]+$ && $4 =~ ^[a-zA-Z0-9._~+/=-]+$ ]] || exit 1
  printf '%s_OAUTH_CLIENT_ID=%s\n%s_OAUTH_CLIENT_SECRET=%s\n' "$upper" "$3" "$upper" "$4" \
    | infisical secrets set --file /dev/stdin --env prod --silent >/dev/null 2>&1 || exit 1
  storedId=$(infisical secrets get "${upper}_OAUTH_CLIENT_ID" --env prod --plain --silent 2>/dev/null) || exit 1
  storedSecret=$(infisical secrets get "${upper}_OAUTH_CLIENT_SECRET" --env prod --plain --silent 2>/dev/null) || exit 1
  [[ $storedId == "$3" && $storedSecret == "$4" ]]
)

cmdSet() {
  local provider="$1" dir="$2" id="$3" secret="$4" shared="$5" domain="$6"
  [ -n "$id" ] && [ -n "$secret" ] || die "Supply --id and a secret using --secret-stdin"
  [[ "$id" != *[[:space:]]* && "$secret" != *[[:space:]]* ]] || die "Invalid credential whitespace"
  section "Set $provider OAuth creds"
  ensureCfAuth
  local upper
  upper="$(printf '%s' "$provider" | tr '[:lower:]' '[:upper:]')"
  if [ "$shared" = 1 ]; then
    persistShared "$upper" "$dir" "$id" "$secret" || die "Shared broker write unverified. Check the selected project before retrying."
    ok "Persisted shared credentials for $provider"
  fi
  (cd -- "$dir" && putWorkerSecret "${upper}_CLIENT_ID" "$id" && putWorkerSecret "${upper}_CLIENT_SECRET" "$secret")
  log "Register redirect/callback → https://$domain/api/auth/${provider}/callback"
  cmdVerify "$domain" "$provider" "$id"
}

# Probe the first GET response without following redirects or logging state.
cmdVerify() {
  local domain="$1" p expected result endpoint rc=0
  shift
  section "Verify live sign-in endpoints — $domain"
  while [ "$#" -gt 0 ]; do
    p="$1"
    expected="$2"
    shift 2
    case "$p" in
      google) endpoint=https://accounts.google.com/o/oauth2/v2/auth ;;
      github) endpoint=https://github.com/login/oauth/authorize ;;
      *) die "Unsupported provider" ;;
    esac
    if ! result="$(curl -q --silent --max-time 15 --output /dev/null --write-out '%{http_code} %{redirect_url}' -A "$REAL_UA" "https://$domain/api/auth/$p?next=%2F")"; then
      warn "$p sign-in probe failed"
      rc=1
    elif [[ "$result" == "302 $endpoint?"?* ]] && printf '%s\n%s' "$expected" "${result#302 }" | node -e '
      const input = require("node:fs").readFileSync(0, "utf8");
      const split = input.indexOf("\n");
      const expected = input.slice(0, split);
      const location = input.slice(split + 1);
      const [provider, callback] = process.argv.slice(1);
      if (/[\r\n#]/.test(location) || /%(?![a-f0-9]{2})/i.test(location)) process.exit(1);
      const params = new URL(location).searchParams;
      const keys = [...params.keys()];
      const id = params.get("client_id");
      if (new Set(keys).size !== keys.length || params.has("error") || !id || /[^!-~]/.test(id) || (expected && id !== expected)) process.exit(1);
      if ((provider === "google" || params.has("redirect_uri")) && params.get("redirect_uri") !== callback) process.exit(1);
    ' "$p" "https://$domain/api/auth/$p/callback" >/dev/null 2>&1; then
      ok "$p authorization redirect verified"
    else
      warn "$p did not return the expected authorization redirect"
      rc=1
    fi
  done
  return "$rc"
}

cmdChecklist() {
  local domain="$1"
  section "OAuth client setup in the provider console"
  cat >&2 <<EOF

GOOGLE  (use the approved project and consent brand)
  1. https://console.cloud.google.com/auth/clients   (Google Auth Platform → Clients → Create client)
  2. Application type: Web application
  3. Authorized redirect URI:  https://$domain/api/auth/google/callback
  4. Consent screen (Branding/Audience): app name + support email; scopes openid + email + profile
     (+ .../auth/drive.file if the app uses Google Drive). Publish or add yourself as a test user.
  5. Copy the Client ID + Client Secret (secret shown ONCE).
  6. Supply the secret on stdin. Use --shared only for the approved broker project and consent brand:
       provision-oauth.sh set google --id <ID> --secret-stdin --shared --domain $domain
     …or just wire THIS project:
       provision-oauth.sh set google --id <ID> --secret-stdin --domain $domain

GITHUB
  1. https://github.com/settings/applications/new
  2. Homepage URL:            https://$domain
  3. Authorization callback:  https://$domain/api/auth/github/callback
  4. Register → copy Client ID → Generate a client secret.
  5. provision-oauth.sh set github --id <ID> --secret-stdin [--shared] --domain $domain

Confirm callback registration, account, environment and consent scope before reusing a client.
A 302 only checks the first redirect. Test login and session issuance with an approved test account.
EOF
}

main() {
  local cmd="${1:-}" wranglerLogin=0 stdinSecret=0 seen=" "
  shift || true
  local dir="$PWD" domain="" id="" secret="" shared=0 provider=""
  # First positional after a subcommand may be the provider (for 'set').
  if [ "$cmd" = set ]; then
    [ "$#" -gt 0 ] || die "set <google|github>"
    provider="$1"
    shift
  fi
  while [ $# -gt 0 ]; do
    case "$1" in
      --dir | --domain | --id)
        [ "$#" -ge 2 ] && [ -n "$2" ] && [[ "$2" != --* ]] || die "Missing option value"
        ;;
      --secret) die "Supply the secret through --secret-stdin" ;;
      --shared | --secret-stdin | --wrangler-login) ;;
      *) die "Unknown option" ;;
    esac
    [[ "$seen" != *" $1 "* ]] || die "Duplicate option"
    seen+="$1 "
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
      --shared)
        shared=1
        shift
        ;;
      --secret-stdin)
        stdinSecret=1
        shift
        ;;
      --wrangler-login)
        wranglerLogin=1
        shift
        ;;
    esac
  done
  if [ "$cmd" != set ] && [[ "$seen" == *" --id "* || "$seen" == *" --secret"* || "$shared" = 1 ]]; then
    die "Credential options require set"
  fi
  [ -d "$dir" ] || die "project dir not found: $dir"
  dir="$(CDPATH="" cd -- "$dir" && pwd -P)"
  case "$cmd" in
    wire | set | verify | checklist)
      if usesPostVisionSync "$dir" "$domain"; then
        [ "$cmd" = checklist ] || die "Post Vision uses native sync. Run checklist and verify the held Worker separately."
        postVisionChecklist
        return
      fi
      ;;
  esac
  domain="$(resolveDomain "$dir" "$domain")"
  case "$cmd" in
    wire | set | verify | checklist)
      local label='[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?'
      [[ ${#domain} -le 253 && "$domain" =~ ^$label([.]$label)*$ ]] || die "Expected a host name. Supply --domain explicitly."
      if [ "$cmd" != checklist ]; then
        if ! command -v node >/dev/null || ! command -v curl >/dev/null; then
          die "Verification needs Node.js and curl"
        fi
      fi
      ;;
  esac
  case "$cmd" in
    wire) cmdWire "$dir" "$domain" ;;
    set)
      [ "$provider" = google ] || [ "$provider" = github ] || die "set <google|github>"
      if [ "$stdinSecret" = 1 ]; then
        [ -z "$secret" ] || die "Use one secret input"
        IFS= read -rs secret || [ -n "$secret" ] || die "Missing secret on stdin"
      fi
      cmdSet "$provider" "$dir" "$id" "$secret" "$shared" "$domain"
      ;;
    verify) cmdVerify "$domain" google "" github "" ;;
    checklist) cmdChecklist "$domain" ;;
    "" | -h | --help | help)
      grep -E '^#( |$)' "$0" | sed -E 's/^# ?//' | head -28 >&2
      ;;
    *) die "unknown command: $cmd (wire|set|verify|checklist)" ;;
  esac
}

main "$@"
