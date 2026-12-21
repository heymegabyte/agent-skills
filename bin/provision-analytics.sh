#!/usr/bin/env bash
# Usage: provision-analytics.sh <project_slug> <primary_domain> [worker_name]
# Node 24. Read stdout as data. See openspec/changes/guard-analytics-provisioning/design.md.
set -euo pipefail
exec node "$(dirname "$0")/provision-analytics.mjs" "$@"
