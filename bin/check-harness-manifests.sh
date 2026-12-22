#!/usr/bin/env bash
set -euo pipefail
if (($#)); then
  printf '%s\n' 'Usage: check-harness-manifests.sh' >&2
  exit 2
fi
root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
exec node "$root/gen-harness-manifests.mjs" --check
