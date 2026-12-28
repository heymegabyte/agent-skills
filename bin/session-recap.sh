#!/usr/bin/env bash
# Usage: bash bin/session-recap.sh [N|YYYY-MM|YYYY-MM-DD|today] [--json]
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
# shellcheck source=lib/emit-json.sh
. "$ROOT/bin/lib/emit-json.sh"

if [ -n "${CHANGELOG:-}" ]; then
  SOURCE=$CHANGELOG
else
  PROJECT=$(git rev-parse --show-toplevel 2>/dev/null || pwd)
  SOURCE=$PROJECT/CHANGELOG.md
fi
if [ ! -f "$SOURCE" ]; then
  printf 'Changelog not found at %s. Set CHANGELOG to select a file.\n' "$SOURCE" >&2
  exit 1
fi
DIR=$(cd "$(dirname -- "$SOURCE")" && pwd -P)
REPO=$(git -C "$DIR" rev-parse --show-toplevel 2>/dev/null || printf '%s' "$DIR")
META=$(emit_meta_block "$REPO" "$(emit_iso_ts)" "$(emit_git_sha "$REPO")")
exec python3 "$ROOT/bin/lib/session_recap.py" "$SOURCE" "$META" "$@"
