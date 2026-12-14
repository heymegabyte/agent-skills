#!/bin/bash
# Usage: bash check-routes.sh <origin> <planned-pages.json>
set -eu
HERE="$(cd -- "$(dirname -- "$0")" && pwd)"
exec node "$HERE/_public-pages.mjs" "$@"
