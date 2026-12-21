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
# Each run has a private directory below the UTC date. Findings are advisory.
# Return the first failed scanner status or a nonzero report validation status.
set -euo pipefail
unset CDPATH
umask 077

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
  --out <dir>     Evidence root relative to caller (default: <repo>/.deep-check).
                  Use the printed reports path for this run. Zero sources fails validation.
  --mode          Which audit(s) to run (default: both).
  --dry-run       Print the plan + resolved versions; run nothing.

  Env: KNIP_VERSION=$KNIP_VERSION  JSCPD_VERSION=$JSCPD_VERSION  JSCPD_MIN_TOKENS=$JSCPD_MIN_TOKENS
EOF
}

invalidPlan() {
  printf 'deep-check: %s\n' "$1" >&2
  exit 2
}

while (($#)); do
  case "$1" in
    --repo | --out | --mode)
      [[ -n "${2:-}" && "$2" != --* ]] || invalidPlan "missing value for $1"
      case "$1" in
        --repo) repo="$2" ;;
        --out) out="$2" ;;
        --mode) mode="$2" ;;
      esac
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
    *) invalidPlan 'unknown argument' ;;
  esac
done

[[ -d "$repo" ]] || invalidPlan '--repo must be an existing directory'
case "$mode" in
  knip | jscpd | both) ;;
  *) invalidPlan '--mode must be knip, jscpd or both' ;;
esac
pin='^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$'
if [[ "$mode" != jscpd && ! "$KNIP_VERSION" =~ $pin ]]; then
  invalidPlan 'KNIP_VERSION must be a pinned x.y.z version'
fi
if [[ "$mode" != knip ]]; then
  [[ "$JSCPD_VERSION" =~ $pin ]] || invalidPlan 'JSCPD_VERSION must be a pinned x.y.z version'
  [[ "$JSCPD_MIN_TOKENS" =~ ^[1-9][0-9]*$ ]] || invalidPlan 'JSCPD_MIN_TOKENS must be a positive integer'
fi

repo="$(cd -- "$repo" && pwd -P)"
out="${out:-$repo/.deep-check}"
if [[ "$out" != /* ]]; then out="$PWD/$out"; fi
dated="$out/$(date -u +%Y-%m-%d)"
if ((dry_run)); then
  printf 'deep-check plan (dry-run)\n  repo = %s\n  mode = %s\n  reports = %s/deep-check-run.XXXXXXXX\n' "$repo" "$mode" "$dated"
  if [[ "$mode" != jscpd ]]; then printf '  knip@%s (normal and strict production)\n' "$KNIP_VERSION"; fi
  if [[ "$mode" != knip ]]; then printf '  jscpd@%s (--min-tokens %s)\n' "$JSCPD_VERSION" "$JSCPD_MIN_TOKENS"; fi
  exit 0
fi

for tool in node npx; do
  command -v "$tool" >/dev/null || {
    printf 'deep-check: %s not found\n' "$tool" >&2
    exit 127
  }
done
mkdir -p "$dated"
report_dir="$(mktemp -d "$dated/deep-check-run.XXXXXXXX")"
printf 'reports: %s\n' "$report_dir"
cd -- "$repo" || exit 1
rc=0

# Keep diagnostics in files. Scanner text can contain source or CI command syntax.
recordStatus() {
  printf '%s exit %s\n' "$1" "$2" | tee -a "$report_dir/status.txt"
  if ((rc == 0)); then rc="$2"; fi
}

runKnip() {
  local label="$1" status=0
  shift
  npx --yes "knip@$KNIP_VERSION" --no-progress --no-exit-code "$@" >"$report_dir/$label.txt" 2>&1 || status=$?
  recordStatus "$label" "$status"
}

runJscpd() {
  local status=0 config
  local options=(--min-tokens "$JSCPD_MIN_TOKENS" --reporters "json,console" --report-name jscpd-report --output "$report_dir/jscpd")
  # CLI --ignore replaces a configured list. Merge only our report exclusions
  # into a private copy, leaving the target's file and other settings intact.
  if ! config="$(
    node - "$report_dir" 2>"$report_dir/config.txt" <<'JS'
const fs = require('node:fs');
const path = require('node:path');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const file = ['.jscpd.json', '.config/jscpd.json'].find(name => fs.existsSync(name));
let baseline = file ? read(file) : fs.existsSync('package.json') ? read('package.json').jscpd : undefined;
if (baseline === undefined && fs.existsSync('.jscpd.jsonc')) baseline = read('.jscpd.jsonc');
if (baseline === undefined) {
  process.stdout.write('default');
} else {
  if (!baseline || typeof baseline !== 'object' || Array.isArray(baseline)) throw Error('Invalid jscpd config');
  const { ignore = [] } = baseline;
  if (!Array.isArray(ignore) || !ignore.every(value => typeof value === 'string')) throw Error('Invalid ignore list');
  const merged = { ...baseline, ignore: [...ignore, '**/.deep-check/**', '**/deep-check-run.*/**'] };
  fs.writeFileSync(path.join(process.argv[2], 'baseline.json'), JSON.stringify(merged), {flag: 'wx'});
  process.stdout.write('repository');
}
JS
  )"; then
    recordStatus jscpd-config 2
    return
  fi
  if [[ "$config" == repository ]]; then
    options+=(--config "$report_dir/baseline.json")
  else
    options+=(--ignore "**/node_modules/**,**/dist/**,**/storybook-static/**,**/*.generated.*,**/.deep-check/**,**/deep-check-run.*/**")
  fi
  npx --yes "jscpd@$JSCPD_VERSION" . "${options[@]}" >"$report_dir/jscpd.txt" 2>&1 || status=$?
  if ((status == 0)); then
    node - "$report_dir/jscpd/jscpd-report.json" <<'JS' || status=$?
const fs = require('node:fs');
const path = require('node:path');
const file = process.argv[2];
try {
  if (!fs.lstatSync(path.dirname(file)).isDirectory() || !fs.lstatSync(file).isFile()) throw Error();
  const { statistics, duplicates } = JSON.parse(fs.readFileSync(file, 'utf8'));
  const { sources, clones } = statistics.total;
  if (!Number.isSafeInteger(sources) || sources < 1 || !Array.isArray(duplicates) || clones !== duplicates.length) throw Error();
  console.log('jscpd sources %d, clones %d', sources, clones);
} catch {
  console.error('deep-check: missing, invalid or empty jscpd report');
  process.exitCode = 2;
}
JS
  fi
  recordStatus jscpd "$status"
}

if [[ "$mode" != jscpd ]]; then
  runKnip knip-normal
  runKnip knip-strict --strict --production
fi
if [[ "$mode" != knip ]]; then runJscpd; fi
exit "$rc"
