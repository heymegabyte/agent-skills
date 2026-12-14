#!/usr/bin/env bash
# Usage: bash .lint-stack/log-check.sh NAME COMMAND [ARG ...]
set -euo pipefail

if (($# < 2)) || [[ ! $1 =~ ^[a-zA-Z0-9][a-zA-Z0-9_-]*$ ]]; then
  printf '%s\n' 'Expected a simple check name and command.' >&2
  exit 2
fi
NAME=$1
shift

umask 077
mkdir -p .lint-history
LOG=".lint-history/$NAME-$(date +%Y%m%d-%H%M%S)-$$.log"
# Reserve the file before starting the command.
(
  set -C
  : >"$LOG"
)
unset FORCE_COLOR
export NO_COLOR=1
"$@" 2>&1 | tee "$LOG"
