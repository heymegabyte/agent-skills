#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v semgrep >/dev/null 2>&1; then
  printf '%s\n' 'semgrep not installed — advisory skip (exit 127)' >&2
  exit 127
fi

export SEMGREP_ENABLE_VERSION_CHECK=0 SEMGREP_SEND_METRICS=off
semgrep --version
shopt -s nullglob
configs=(*.yaml *.yml)
fixtures=(fixtures/*)
if ((${#configs[@]} == 0 || ${#configs[@]} != ${#fixtures[@]})); then
  printf '%s\n' 'Expected one fixture per config and at least one config' >&2
  exit 1
fi

fail=0
seen=' '
for config in "${configs[@]}"; do
  name=${config%.*}
  matches=("fixtures/$name".*)
  if ((${#matches[@]} != 1)) || [[ ! -f $config || ! -f ${matches[0]} || $seen == *" $name "* ]]; then
    printf 'Invalid config or fixture pair for %s\n' "$config" >&2
    exit 1
  fi
  seen+="$name "
  fixture=${matches[0]}
  # Require the kit's simple "- id: name" convention and both annotation types.
  awk '
    NR == FNR && $1 == "-" && $2 == "id:" { ids[$3]++; next }
    NR != FNR && ($2 == "ruleid:" || $2 == "ok:") { cases[$3, $2]++ }
    END {
      if (!length(ids)) exit 1
      for (id in ids)
        if (ids[id] != 1 || !cases[id, "ruleid:"] || !cases[id, "ok:"]) exit 1
    }
  ' "$config" "$fixture" || {
    printf 'Missing rule ID or fixture annotations for %s\n' "$config" >&2
    exit 1
  }
  printf '== %s ==\n' "$name"
  if ! semgrep scan --metrics=off --test --config "$config" "$fixture"; then
    fail=1
  fi
done
exit "$fail"
