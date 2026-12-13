#!/usr/bin/env bash
# Local gate 14. Keep the public Bash command and delegate parsing to Node.
set -eu
cd "$(dirname "${BASH_SOURCE[0]}")/.."
exec node bin/check-doc-counts.mjs "$@"
