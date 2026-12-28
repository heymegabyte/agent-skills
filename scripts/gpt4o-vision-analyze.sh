#!/usr/bin/env bash
# Usage: gpt4o-vision-analyze.sh <image_path> [prompt] [low|high]
set -euo pipefail
exec python3 "$(dirname "$0")/visual-review.py" single "$@"
