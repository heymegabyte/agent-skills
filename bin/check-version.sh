#!/usr/bin/env bash
# Report the installed version without invoking an updater or claiming freshness.
set -euo pipefail
if (($#)); then
  printf '%s\n' 'Usage: check-version.sh' >&2
  exit 2
fi
root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
version=$("$root/with-subscription-cli.sh" claude --version)
[[ -n "$version" ]] || exit 1
printf 'Current Claude Code: %s\n' "$version"
date -u '+Checked: %Y-%m-%dT%H:%M:%SZ'
