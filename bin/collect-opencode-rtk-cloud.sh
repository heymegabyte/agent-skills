#!/usr/bin/env bash
set -uo pipefail

invalidRequest() {
  printf '%s\n' 'Expected absolute runtime and reader paths and two lookbacks of 1 to 168 hours' >&2
  exit 2
}

validLookback() {
  [[ $1 =~ ^[0-9]{1,3}$ ]] && ((10#$1 >= 1 && 10#$1 <= 168))
}

(($# == 4)) || invalidRequest
PYTHON=$1
PAPERCLIP_READER=$2
OMEN_HOURS=$3
PAPERCLIP_HOURS=$4

[[ $PYTHON == /* && -f $PYTHON && -x $PYTHON ]] || invalidRequest
[[ $PAPERCLIP_READER =~ ^/[a-zA-Z0-9_./-]+$ ]] || invalidRequest
validLookback "$OMEN_HOURS" || invalidRequest
validLookback "$PAPERCLIP_HOURS" || invalidRequest

RUNTIME=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../control-plane" && pwd -P) || exit 1
COLLECTOR=$RUNTIME/rtk-opencode-graph-cloud.py
STATUS=0
"$PYTHON" "$COLLECTOR" --lookback-hours "$OMEN_HOURS" || STATUS=$?

# Do not publish a partial batch, even if it happens to be valid JSON.
umask 077
BATCH=$(mktemp "${TMPDIR:-/tmp}/rtk-batch.XXXXXXXX") || exit 1
trap 'rm -f -- "$BATCH"' EXIT
trap 'exit 1' HUP INT TERM
LIMIT=$((256 * 1024))
ssh -o BatchMode=yes -o ConnectTimeout=8 ubuntu "env PYTHONDONTWRITEBYTECODE=1 python3 $PAPERCLIP_READER --lookback-hours $PAPERCLIP_HOURS" \
  | head -c "$((LIMIT + 1))" >"$BATCH" || exit $?
SIZE=$(wc -c <"$BATCH") || exit 1
if ((SIZE == 0 || SIZE > LIMIT)); then
  printf '%s\n' 'Invalid Paperclip receipt batch size' >&2
  exit 1
fi
"$PYTHON" "$COLLECTOR" --paperclip-batch <"$BATCH" || STATUS=$?
exit "$STATUS"
