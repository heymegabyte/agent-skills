#!/bin/bash -p
# Start the pinned local evidence server inside one Paperclip run's private state.
set -euo pipefail
umask 077

if [[ $# != 3 || ! "${PAPERCLIP_RUN_ID:-}" =~ ^[[:xdigit:]]{8}(-[[:xdigit:]]{4}){3}-[[:xdigit:]]{12}$ ]]; then
  printf 'Context Mode requires a Paperclip run ID and absolute node, server and state paths\n' >&2
  exit 2
fi

node="$1"
server="$2"
root="$3"
directory="$root/$PAPERCLIP_RUN_ID"
expected=2e2069d61962a231d19d340beb82b94ccf2de13ec527455987e5cff10d6223b2

canonicalPath() {
  local resolved
  [[ "$1" == /* && "$1" != *$'\n'* && ! -L "$1" ]] || return 1
  resolved=$(realpath "$1") && [[ "$resolved" == "$1" ]]
}

privateDirectory() {
  local info
  [[ -d "$1" ]] && canonicalPath "$1" || return 1
  case "$OSTYPE" in
    darwin*)
      # Include the file type and special bits. %OLp alone masks the sticky bit.
      info=$(stat -f '%u:%Op' "$1") && [[ "$info" == "$EUID:40700" ]]
      ;;
    linux*)
      info=$(stat -c '%u:%a' "$1") && [[ "$info" == "$EUID:700" ]]
      ;;
    *) return 1 ;;
  esac
}

# Limit verification tools to the system PATH without changing the server's PATH.
(
  PATH=/usr/bin:/bin
  [[ -f "$node" && -x "$node" && -f "$server" ]] || exit 2
  canonicalPath "$node" && canonicalPath "$server" && privateDirectory "$root" || exit 2
  case "$OSTYPE" in
    darwin*) observed=$(env -i /usr/bin/shasum -a 256 <"$server") || exit 2 ;;
    linux*) observed=$(sha256sum <"$server") || exit 2 ;;
    *) exit 2 ;;
  esac
  [[ "${observed%% *}" == "$expected" ]] || exit 2

  # Concurrent starts may create the same child. Validate the winner in either case.
  if [[ ! -e "$directory" && ! -L "$directory" ]]; then
    mkdir "$directory" 2>/dev/null || [[ -d "$directory" ]] || exit 2
  fi
  privateDirectory "$directory" || exit 2
)

unset NODE_OPTIONS NODE_PATH
export CONTEXT_MODE_DATA_DIR="$directory"
exec "$node" "$server" --agent codex
