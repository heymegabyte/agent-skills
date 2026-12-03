#!/usr/bin/env bash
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
for path in "$node" "$server" "$root"; do
  [[ "$path" == /* && "$(realpath -e -- "$path")" == "$path" ]] || exit 2
done
[[ -x "$node" && -f "$server" && -d "$root" ]] || exit 2
[[ "$(stat -c '%u:%a' -- "$root")" == "$(id -u):700" ]] || exit 2
expected=2e2069d61962a231d19d340beb82b94ccf2de13ec527455987e5cff10d6223b2
observed="$(sha256sum <"$server")"
[[ "${observed%% *}" == "$expected" ]] || exit 2

directory="$root/$PAPERCLIP_RUN_ID"
mkdir -p -- "$directory"
[[ "$(realpath -e -- "$directory")" == "$directory" ]] || exit 2
[[ "$(stat -c '%u:%a' -- "$directory")" == "$(id -u):700" ]] || exit 2
export CONTEXT_MODE_DATA_DIR="$directory"
exec "$node" "$server" --agent codex
