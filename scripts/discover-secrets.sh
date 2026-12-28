#!/bin/bash
# Run directly. The human-readable report is never shell input.
if (return 0 2>/dev/null); then
  printf '%s\n' 'Run discover-secrets.sh directly.' >&2
  return 2
fi

set -euo pipefail
export LC_ALL=C

usage() {
  printf '%s\n' 'Usage: discover-secrets.sh [--check KEY_NAME | --help]' \
    'No arguments prints a fixed priority report. No values are printed.' \
    'Use a trusted PATH, working directory and absolute HOME.' \
    'Checks use get-secret, the first eligible env file, then Emdash config.' \
    'Only exact KEY_NAME= declarations count, including empty assignments.' \
    'Check exits: 0 detected, 1 no match detected, 2 invalid invocation.' \
    'Presence does not verify credentials. Treat the report as private.'
}

if [[ $# == 1 && $1 == --help ]]; then
  usage
  exit 0
fi
if (($# != 0)); then
  if [[ $# != 2 || $1 != --check || ! ${2:-} =~ ^[a-zA-Z_][a-zA-Z0-9_]*$ ]]; then
    usage >&2
    exit 2
  fi
fi
if [[ ${HOME:-} != /* || $HOME == / ]]; then
  printf '%s\n' 'An absolute user home directory is required.' >&2
  exit 2
fi

# Keep quarantined credentials out of every helper process.
unset CLOUDFLARE_API_KEY CF_API_KEY CLOUDFLARE_EMAIL CF_EMAIL
EMDASH_CONFIG="$HOME/.config/emdash"
isInventoryFile() {
  [[ -f $1 && ! -L $1 && -r $1 ]]
}

# Preserve first-file precedence. Never source an environment file.
ENV_LOCAL=''
for candidate in .env.local ../.env.local "$HOME/.env.local" "${CLAUDE_ENV_FILE:-}"; do
  if isInventoryFile "$candidate"; then
    ENV_LOCAL=$candidate
    break
  fi
done

hasDeclaration() {
  [[ -n $ENV_LOCAL ]] && grep -q "^$1=" 2>/dev/null <"$ENV_LOCAL"
}

# Callers pass only validated names or entries from the fixed list.
lookupSource() {
  local key=$1 alias
  case "$(printf '%s' "$key" | tr '[:lower:]' '[:upper:]')" in
    CLOUDFLARE_API_KEY | CF_API_KEY) return 1 ;;
  esac
  if get-secret "$key" >/dev/null 2>&1; then
    printf '%s\n' chezmoi
  elif hasDeclaration "$key"; then
    printf '%s\n' env-local
  elif [[ $2 == check ]]; then
    alias=$(printf '%s' "$key" | tr '[:upper:]_' '[:lower:]-')
    if isInventoryFile "$EMDASH_CONFIG/$key" || isInventoryFile "$EMDASH_CONFIG/$alias"; then
      printf '%s\n' emdash-config
    else
      return 1
    fi
  else
    return 1
  fi
}

if (($# == 2)); then
  if location=$(lookupSource "$2" check); then
    printf 'found:%s\n' "$location"
    exit 0
  fi
  printf '%s\n' not-found
  exit 1
fi

# Priority services for product building
PRIORITY_KEYS=(
  # AI
  OPENAI_API_KEY ANTHROPIC_API_KEY GEMINI_API_KEY DEEPGRAM_API_KEY
  ELEVENLABS_API_KEY REPLICATE_API_KEY MISTRAL_API_KEY CEREBRAS_API_KEY
  # Cloud
  CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID
  # Payments
  STRIPE_API_KEY STRIPE_SECRET_KEY
  # Email
  RESEND_API_KEY SENDGRID_API_KEY
  # Media
  PEXELS_API_KEY PIXABAY_API_KEY IDEOGRAM_API_KEY
  # Social
  SLACK_WEBHOOK_URL SLACK_API_TOKEN DISCORD_BOT_TOKEN
  POSTIZ_API_KEY TWITTER_BEARER_TOKEN
  # Communication
  TWILIO_ACCOUNT_SID TWILIO_AUTH_TOKEN
  TELEGRAM_BOT_TOKEN
  # Dev
  GITHUB_TOKEN
  # Search
  GOOGLE_SEARCH_API_KEY SERP_API_KEY TAVILY_API_KEY
  # Self-hosted
  HASS_TOKEN
)

printf '%s\n\n' '=== Emdash Secret Discovery ==='
printf '%s\n' 'Priority keys:'
for key in "${PRIORITY_KEYS[@]}"; do
  if location=$(lookupSource "$key" report); then
    printf '  ✅ %s (%s)\n' "$key" "$location"
  else
    printf '  ❌ %s\n' "$key"
  fi
done

reportFile() {
  if isInventoryFile "$EMDASH_CONFIG/$2"; then
    printf '%s: ✅\n' "$1"
  else
    printf '%s: ❌\n' "$1"
  fi
}

printf '\n'
reportFile 'Coolify token' coolify-token
reportFile 'GCP service account' gcp-service-account.json
