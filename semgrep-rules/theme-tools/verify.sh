#!/usr/bin/env bash
set -euo pipefail
unset CDPATH
cd "$(dirname "$0")"

if ! command -v semgrep >/dev/null 2>&1; then
  printf '%s\n' 'semgrep not installed — advisory skip (exit 127)' >&2
  exit 127
fi

export SEMGREP_ENABLE_VERSION_CHECK=0 SEMGREP_SEND_METRICS=off
exec python3 -I ./verify.py
