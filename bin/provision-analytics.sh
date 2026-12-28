#!/usr/bin/env bash
# Usage: provision-analytics.sh <project_slug> <primary_domain> [worker_name]
# Node 24. Read stdout as data. See openspec/changes/guard-analytics-provisioning/design.md.
set -euo pipefail
directory=.
if [[ $0 == */* ]]; then
  directory=${0%/*}
fi
exec node "$directory/provision-analytics.mjs" "$@"
