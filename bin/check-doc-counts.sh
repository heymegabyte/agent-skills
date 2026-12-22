#!/usr/bin/env bash
# Local gate 14. Keep the public Bash command and delegate parsing to Node.
set -euo pipefail
root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
cd -- "$root"
exec node bin/check-doc-counts.mjs "$@"
