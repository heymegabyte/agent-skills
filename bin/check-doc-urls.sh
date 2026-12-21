#!/usr/bin/env bash
# Manual external documentation audit. Use --offline to inventory without network traffic.
# bash bin/check-doc-urls.sh [--json] [--timeout SECONDS] [--offline]
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
exec node --experimental-strip-types "$root/bin/doc-url-audit.ts" "$@"
