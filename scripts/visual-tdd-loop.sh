#!/usr/bin/env bash
# Usage: visual-tdd-loop.sh <URL> [max_iterations]
set -euo pipefail
exec python3 "$(dirname "$0")/visual-review.py" batch "$@"
