#!/usr/bin/env bash
set -uo pipefail

runtime=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../control-plane" && pwd -P) || exit 1
python=$1
paperclip_reader=$2
omen_hours=$3
paperclip_hours=$4

if [[ "$python" != /* || "$paperclip_reader" != /* ||
  ! "$paperclip_reader" =~ ^/[a-zA-Z0-9_./-]+$ ||
  ! "$paperclip_hours" =~ ^[0-9]+$ ]]; then
  printf '%s\n' 'Invalid OpenCode collector runtime or lookback' >&2
  exit 2
fi

status=0
"$python" "$runtime/rtk-opencode-graph-cloud.py" --lookback-hours "$omen_hours" || status=$?
ssh -o BatchMode=yes -o ConnectTimeout=8 ubuntu "env PYTHONDONTWRITEBYTECODE=1 python3 $paperclip_reader --lookback-hours $paperclip_hours" \
  | "$python" "$runtime/rtk-opencode-graph-cloud.py" --paperclip-batch || status=$?
exit "$status"
