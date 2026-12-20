#!/usr/bin/env bash
# Validate the Theme.Tools Semgrep starter checks against their ruleid/ok fixtures.
# Advisory + CI-safe: a missing Semgrep CLI exits 127 so a guarded caller can skip,
# never masking a real failure (the exact pattern theme-bash-masked-check forbids).
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v semgrep >/dev/null 2>&1; then
  echo "semgrep not installed — advisory skip (exit 127)"
  exit 127
fi

semgrep --version
fail=0
for pair in "unstable-key:tsx" "render-boundary:ts" "masked-check:sh" "transient-prefix:ts" "react-inline-style-drop:tsx" "stale-tarball-pin:generic"; do
  rule="${pair%%:*}"
  ext="${pair##*:}"
  echo "== ${rule} =="
  if ! semgrep scan --metrics=off --test --config "${rule}.yaml" "fixtures/${rule}.${ext}"; then
    fail=1
  fi
done

if [ "${fail}" -ne 0 ]; then
  echo "FAIL: one or more starter checks did not match their fixtures" >&2
fi
exit "${fail}"
