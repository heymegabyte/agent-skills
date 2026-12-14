#!/usr/bin/env bash
# Report local CLI availability without initiating sign-in or model requests.
# --quiet emits the legacy policy verdict and skips all CLI probes.
# Requires Node.js, like the catalog checks. Probe failures are negative signals.
set -euo pipefail
ENTRY=$(node -p 'require("node:fs").realpathSync(process.argv[1])' -- "${BASH_SOURCE[0]}")
exec node "$(dirname "$ENTRY")/lib/provider-capability.mjs" "$@"
