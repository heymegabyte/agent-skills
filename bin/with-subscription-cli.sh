#!/usr/bin/env bash
# Launch Claude or Codex without the listed billing overrides. Stored account
# selection remains client-owned. This launcher cannot prove a billing method.
# Antigravity support is limited to version and sign-in status diagnostics.
set -euo pipefail

usage() {
  printf '%s\n' 'Usage: with-subscription-cli.sh <claude|codex> [args...]' \
    '       with-subscription-cli.sh agy --version' \
    '       with-subscription-cli.sh agy login --status' >&2
  exit 2
}

[ "$#" -gt 0 ] || usage
CLI="$1"
shift
case "$CLI" in
  claude | codex) ;;
  agy)
    if [ "$#" -eq 1 ] && [ "$1" = '--version' ]; then
      :
    elif [ "$#" -ne 2 ] || [ "$1" != 'login' ] || [ "$2" != '--status' ]; then
      usage
    fi
    ;;
  *) usage ;;
esac

if ! BIN="$(type -P "$CLI")"; then
  printf 'with-subscription-cli.sh: %s not found on PATH\n' "$CLI" >&2
  exit 127
fi
unset ANTHROPIC_API_KEY ANTHROPIC_AUTH_TOKEN OPENAI_API_KEY CODEX_API_KEY
if [ "$CLI" = agy ]; then
  unset GEMINI_API_KEY GOOGLE_API_KEY
fi
exec "$BIN" "$@"
