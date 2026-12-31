#!/usr/bin/env bash
# Run from the trusted skills checkout. Never invoke helper scripts in a target.
# Usage: security-supply-chain.sh [--json] [--strict] [project-dir]
set -uo pipefail
unset CDPATH
SKILLS_ROOT=$(cd -P -- "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P) || exit 1
# shellcheck source=bin/lib/emit-json.sh
source "$SKILLS_ROOT/bin/lib/emit-json.sh" || exit 1
JSON=0
STRICT=0
PROJECT=""
usage() {
  printf '%s\n' 'Usage: security-supply-chain.sh [--json] [--strict] [project-dir]' >&2
  exit 2
}
for arg in "$@"; do
  case "$arg" in
    --json) JSON=1 ;;
    --strict) STRICT=1 ;;
    -*) usage ;;
    *)
      [[ -z "$PROJECT" && -n "$arg" ]] || usage
      PROJECT="$arg"
      ;;
  esac
done
cd -P -- "${PROJECT:-$PWD}" || exit 1
PROJECT=$(pwd -P) || exit 1
PASS=0
FAIL=0
SKIP=0
MISSING=0
CHECKS=()
recordCheck() {
  case "$2" in
    pass) PASS=$((PASS + 1)) ;;
    fail) FAIL=$((FAIL + 1)) ;;
    skip) SKIP=$((SKIP + 1)) ;;
  esac
  printf '%s [%s] %s\n' "$1" "$2" "$3" >&2
  CHECKS+=("{\"name\":\"$1\",\"status\":\"$2\",\"details\":\"$3\"}")
}

shopt -s nullglob dotglob
WORKFLOWS=(.github/workflows/*.yml .github/workflows/*.yaml)
if [[ -L .github || -L .github/workflows ]]; then
  recordCheck sha-pin fail "linked workflow directory"
elif [[ ${#WORKFLOWS[@]} -eq 0 ]]; then
  recordCheck sha-pin skip "no workflows"
elif node "$SKILLS_ROOT/scripts/sha-pin-actions.mjs" --check "${WORKFLOWS[@]}" >/dev/null 2>&1; then
  recordCheck sha-pin pass "remote action references pinned"
else
  recordCheck sha-pin fail "mutable reference or workflow check error"
fi

checkDependencies() {
  node --input-type=module <<'JS'
import { readFileSync, lstatSync } from 'node:fs';
function object(value) {
  if (!value || Array.isArray(value) || typeof value !== 'object') throw Error();
  return value;
}
function spec(value) {
  if (typeof value !== 'string') throw Error();
  if (/^(?:git(?:\+[^:]+)?:|git@|github:|gitlab:|bitbucket:|gist:|[\w.-]+\/[\w.-]+(?:#.*)?$|https?:\/\/[^\s]+\.git(?:#.*)?$)/i.test(value.trim())) process.exit(3);
}
function dependencies(row) {
  for (const key of ['dependencies','devDependencies','optionalDependencies','peerDependencies','requires']) {
    if (Object.hasOwn(row,key)) for (const value of Object.values(object(row[key]))) spec(value);
  }
}
function lock(rows) {
  for (const row of Object.values(object(rows))) {
    object(row);
    for (const key of ['version','resolved','from']) if (Object.hasOwn(row,key)) spec(row[key]);
    if (row.requires) dependencies({requires:row.requires});
    if (Object.hasOwn(row,'dependencies')) lock(row.dependencies);
  }
}
function overrides(rows) {
  for (const value of Object.values(object(rows))) typeof value==='string'?spec(value):overrides(value);
}
for (const file of ['package.json','package-lock.json','npm-shrinkwrap.json']) {
  const info=lstatSync(file,{throwIfNoEntry:false});
  if (!info) continue;
  if (!info.isFile()) throw Error();
  const data=object(JSON.parse(readFileSync(file,'utf8')));
  if (file==='package.json') {
    dependencies(data);
    if (Object.hasOwn(data,'overrides')) overrides(data.overrides);
  } else {
    for (const row of Object.values(object(data.packages??{}))) {
      dependencies(object(row));
      if (Object.hasOwn(row,'resolved')) spec(row.resolved);
    }
    if (Object.hasOwn(data,'dependencies')) lock(data.dependencies);
  }
}
JS
}
if [[ ! -e package.json && ! -L package.json && ! -e package-lock.json && ! -L package-lock.json && ! -e npm-shrinkwrap.json && ! -L npm-shrinkwrap.json ]]; then
  recordCheck no-git-deps skip "no npm metadata"
else
  checkDependencies >/dev/null 2>&1
  case $? in
    0) recordCheck no-git-deps pass "no Git sources in npm metadata" ;;
    3) recordCheck no-git-deps fail "Git dependency found" ;;
    *) recordCheck no-git-deps fail "npm metadata check error" ;;
  esac
fi

GL_PID=""
TH_PID=""
if command -v gitleaks >/dev/null 2>&1; then
  gitleaks git --redact --no-banner --exit-code 183 . >/dev/null 2>&1 &
  GL_PID=$!
fi
if command -v trufflehog >/dev/null 2>&1; then
  trufflehog git file://. --no-verification --fail --fail-on-scan-errors --no-update >/dev/null 2>&1 &
  TH_PID=$!
fi
TV_PID=""
if command -v trivy >/dev/null 2>&1; then
  # SCA + secret + IaC misconfig. --exit-code 1 => a HIGH/CRITICAL finding fails the gate.
  trivy fs --scanners vuln,secret,misconfig --format json --exit-code 1 --severity HIGH,CRITICAL --no-progress . >/dev/null 2>&1 &
  TV_PID=$!
fi
scannerResult() {
  local status=skip
  if [[ -z "$2" ]]; then
    MISSING=1
    if [[ "$STRICT" == 1 ]]; then status=fail; fi
    recordCheck "$1" "$status" "not installed"
    return
  fi
  wait "$2"
  case $? in
    0) recordCheck "$1" pass "no reported findings" ;;
    183) recordCheck "$1" fail "potential secret finding" ;;
    *) recordCheck "$1" fail "scanner error" ;;
  esac
}
scannerResult gitleaks "$GL_PID"
scannerResult trufflehog "$TH_PID"

# trivy/snyk report a finding via exit 1 (not the gitleaks 183 convention).
findingResult() {
  local status=skip
  if [[ -z "$2" ]]; then
    MISSING=1
    if [[ "$STRICT" == 1 ]]; then status=fail; fi
    recordCheck "$1" "$status" "not installed"
    return
  fi
  wait "$2"
  case $? in
    0) recordCheck "$1" pass "no reported findings" ;;
    1) recordCheck "$1" fail "vulnerability or misconfiguration finding" ;;
    *) recordCheck "$1" fail "scanner error" ;;
  esac
}
findingResult trivy "$TV_PID"

# Snyk (commercial SCA): only an npm project, and only when authenticated.
# No token => clean skip (never a hard fail on a missing credential).
if [[ ! -e package.json && ! -L package.json ]]; then
  recordCheck snyk skip "no npm metadata"
elif ! command -v snyk >/dev/null 2>&1; then
  MISSING=1
  SNYK_STATUS=skip
  if [[ "$STRICT" == 1 ]]; then SNYK_STATUS=fail; fi
  recordCheck snyk "$SNYK_STATUS" "not installed"
elif [[ -z "${SNYK_TOKEN:-}" && ! -f "$HOME/.config/configstore/snyk.json" ]]; then
  recordCheck snyk skip "unauthenticated (set SNYK_TOKEN)"
else
  snyk test --severity-threshold=high --json >/dev/null 2>&1
  case $? in
    0) recordCheck snyk pass "no reported findings" ;;
    1) recordCheck snyk fail "vulnerability finding" ;;
    *) recordCheck snyk fail "scanner error" ;;
  esac
fi

if [[ "$PROJECT" != "$SKILLS_ROOT" ]]; then
  recordCheck validate-packs skip "outside trusted skills checkout"
elif node "$SKILLS_ROOT/scripts/validate-packs.mjs" >/dev/null 2>&1; then
  recordCheck validate-packs pass "pack integrity clean"
else
  recordCheck validate-packs fail "pack validation failed"
fi

EXIT=0
if ((FAIL)); then
  EXIT=1
  printf 'Supply-chain audit failed\n' >&2
elif ((MISSING)); then
  printf 'Supply-chain audit incomplete (missing scanner)\n' >&2
else
  printf 'Supply-chain checks passed\n' >&2
fi
printf 'pass=%d fail=%d skip=%d\n' "$PASS" "$FAIL" "$SKIP" >&2
if ((JSON)); then
  TS=$(emit_iso_ts) || exit 1
  GIT_SHA=$(emit_git_sha "$PROJECT")
  printf '{"meta":{"skills_root":"%s","project":"%s","timestamp":"%s","generated_at":"%s","git_sha":"%s"},"checks":[' \
    "$(json_escape "$SKILLS_ROOT")" "$(json_escape "$PROJECT")" "$TS" "$TS" "$(json_escape "$GIT_SHA")"
  (
    IFS=,
    printf '%s' "${CHECKS[*]}"
  )
  printf '],"summary":{"pass":%d,"fail":%d,"skip":%d,"exit":%d}}\n' "$PASS" "$FAIL" "$SKIP" "$EXIT"
fi
exit "$EXIT"
