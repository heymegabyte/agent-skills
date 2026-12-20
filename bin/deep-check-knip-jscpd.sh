#!/usr/bin/env bash
# Deep-check responsibility (theme-agent-kit PLAYBOOK §7): run Knip + jscpd
# baselines with PINNED versions, save raw reports to a dated evidence dir, and
# emit a compact summary. REVIEW-ONLY — never deletes code.
#
# Schedule-agnostic by design: the estate's EXISTING independent scheduler
# invokes this (knip weekly + after structural changes; jscpd monthly +
# cross-repo). This script is the registered RESPONSIBILITY, not a new
# scheduler — it must not create crons or CI of its own (reuse existing
# scheduling per PLAYBOOK §7).
#
# CI-safe + idempotent: a missing CLI exits non-zero with a clear message
# (never a masked pass — cf. the theme-bash-masked-check Semgrep rule). Re-runs
# only overwrite the dated report for the same day.
set -euo pipefail

KNIP_VERSION="${KNIP_VERSION:-6.57.0}"
JSCPD_VERSION="${JSCPD_VERSION:-5.4.4}"
JSCPD_MIN_TOKENS="${JSCPD_MIN_TOKENS:-50}"

repo=""
out="${DEEP_CHECK_OUT:-}"
dry_run=0
mode="both"

usage() {
  cat <<EOF
Usage: deep-check-knip-jscpd.sh --repo <path> [--out <dir>] [--mode knip|jscpd|both] [--dry-run]

  --repo <path>   Target repository root (required).
  --out <dir>     Evidence dir for raw reports (default: <repo>/.deep-check).
  --mode          Which audit(s) to run (default: both).
  --dry-run       Print the plan + resolved versions; run nothing.

  Env: KNIP_VERSION=$KNIP_VERSION  JSCPD_VERSION=$JSCPD_VERSION  JSCPD_MIN_TOKENS=$JSCPD_MIN_TOKENS
EOF
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --repo)
      repo="${2:?--repo needs a path}"
      shift 2
      ;;
    --out)
      out="${2:?--out needs a dir}"
      shift 2
      ;;
    --mode)
      mode="${2:?--mode needs a value}"
      shift 2
      ;;
    --dry-run)
      dry_run=1
      shift
      ;;
    -h | --help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown arg: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

if [ -z "$repo" ]; then
  echo "error: --repo is required" >&2
  usage >&2
  exit 2
fi
if [ ! -d "$repo" ]; then
  echo "error: repo not found: $repo" >&2
  exit 2
fi
[ -n "$out" ] || out="$repo/.deep-check"

stamp="$(date -u +%Y-%m-%d)"
report_dir="$out/$stamp"

if [ "$dry_run" -eq 1 ]; then
  echo "deep-check plan (dry-run):"
  echo "  repo    = $repo"
  echo "  mode    = $mode"
  echo "  reports = $report_dir"
  echo "  knip    = knip@$KNIP_VERSION (normal + --strict --production)"
  echo "  jscpd   = jscpd@$JSCPD_VERSION (--min-tokens $JSCPD_MIN_TOKENS)"
  echo "  note    = review-only; invoked by the existing scheduler, not a new one"
  exit 0
fi

command -v npx >/dev/null 2>&1 || {
  echo "error: npx not found" >&2
  exit 127
}
mkdir -p "$report_dir"

rc=0
run_knip() {
  echo "== knip@$KNIP_VERSION (normal) =="
  (cd "$repo" && npx --yes "knip@$KNIP_VERSION" --no-progress) >"$report_dir/knip-normal.txt" 2>&1 || true
  echo "== knip@$KNIP_VERSION (strict) =="
  (cd "$repo" && npx --yes "knip@$KNIP_VERSION" --no-progress --strict --production) >"$report_dir/knip-strict.txt" 2>&1 || true
  grep -E '\([0-9]+\)' "$report_dir/knip-normal.txt" | head -20 || true
}
run_jscpd() {
  echo "== jscpd@$JSCPD_VERSION (--min-tokens $JSCPD_MIN_TOKENS) =="
  # Honor a repo's own .jscpd.json baseline: jscpd v5 lets a CLI --ignore REPLACE
  # (not merge with) the config file's ignore list, so when the repo ships a config
  # we must omit --ignore and let jscpd read it — otherwise a per-repo baseline
  # (e.g. excluding vendored/generated trees) is silently clobbered by the default
  # below. Repos without a config get the generic build-artifact default.
  if [ -f "$repo/.jscpd.json" ] || [ -f "$repo/.jscpd.jsonc" ]; then
    echo "   using repo .jscpd.json baseline (CLI --ignore omitted so it is not overridden)"
    (cd "$repo" && npx --yes "jscpd@$JSCPD_VERSION" . \
      --min-tokens "$JSCPD_MIN_TOKENS" \
      --reporters json,console \
      --output "$report_dir/jscpd") 2>&1 | tail -15 || rc=1
  else
    (cd "$repo" && npx --yes "jscpd@$JSCPD_VERSION" . \
      --min-tokens "$JSCPD_MIN_TOKENS" \
      --reporters json,console \
      --ignore "**/node_modules/**,**/dist/**,**/storybook-static/**,**/*.generated.*" \
      --output "$report_dir/jscpd") 2>&1 | tail -15 || rc=1
  fi
}

case "$mode" in
  knip) run_knip ;;
  jscpd) run_jscpd ;;
  both)
    run_knip
    run_jscpd
    ;;
  *)
    echo "error: --mode must be knip|jscpd|both" >&2
    exit 2
    ;;
esac

echo "reports: $report_dir"
exit "$rc"
