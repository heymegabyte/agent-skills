#!/usr/bin/env bash
set -euo pipefail

# Resolve relative paths and symlinks before entering a consumer project.
ENTRY=$(node -p 'require("node:fs").realpathSync(process.argv[1])' -- "${BASH_SOURCE[0]}")
exec node "$(dirname "$ENTRY")/lib/install-lint-stack.mjs" "$@"
