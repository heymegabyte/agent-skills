#!/usr/bin/env bash
set -euo pipefail
export PATH="$HOME/.local/bin:$HOME/ai/tools/bin:$HOME/.volta/bin:$PATH"

usage() {
  printf '%s\n' 'Usage: fleet-account-login.sh <claude-1, claude-2 or claude-3>' >&2
  exit 2
}
[ "$#" -eq 1 ] || usage
account="$1"
case "$account" in
  claude-1 | claude-2 | claude-3) ;;
  *) usage ;;
esac

script="$(realpath "${BASH_SOURCE[0]}")"
launcher="$(dirname "$script")/with-subscription-cli.sh"
# shellcheck source=/dev/null
source "$HOME/ai/tools/claw-router/lib/common.sh"
directory="$(cr_account_dir "$account")"
[[ "$directory" == /* && "$directory" != / ]] || exit 2
cr_link_shared_paths "$directory"

unset ANTHROPIC_BASE_URL CLAUDE_CODE_OAUTH_TOKEN
unset CLAUDE_CODE_USE_BEDROCK CLAUDE_CODE_USE_VERTEX CLAUDE_CODE_USE_FOUNDRY
export CLAUDE_CONFIG_DIR="$directory"
bash "$launcher" claude auth login
# Older clients omit configDirectory. Keep the status payload off the terminal.
if ! bash "$launcher" claude auth status 2>/dev/null | jq -es --arg dir "$directory" '
  length == 1 and (.[0] |
    .loggedIn == true and .authMethod == "claude.ai" and
    (has("configDirectory") == false or .configDirectory == $dir))
' >/dev/null 2>&1; then
  printf '%s\n' 'Could not verify the selected Claude subscription account.' >&2
  exit 1
fi
# The jq variable is bound by --arg.
# shellcheck disable=SC2016
cr_config_update '(.accounts[] | select(.name==$n) | .enabled) = true' --arg n "$account"
printf '%s is authenticated and enabled for subscription routing.\n' "$account"
