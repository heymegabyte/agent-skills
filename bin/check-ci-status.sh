#!/usr/bin/env bash
# Check the latest GitHub Actions run for this checkout's HEAD.
# Usage: bash bin/check-ci-status.sh [--json] [--wait]
# Pending is informational unless --wait requests a result within five minutes.
# Missing gh is an optional skip. No workflow is triggered.

set -uo pipefail
JSON=0
WAIT=0
for arg in "$@"; do
  case "$arg" in
    --json) JSON=1 ;;
    --wait) WAIT=1 ;;
    *)
      printf 'Usage: check-ci-status.sh [--json] [--wait]\n' >&2
      exit 2
      ;;
  esac
done

SKILLS_ROOT="$(CDPATH='' cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)" || exit 1
cd "$SKILLS_ROOT" || exit 1
# shellcheck source=bin/lib/emit-json.sh
. "$SKILLS_ROOT/bin/lib/emit-json.sh" || exit 1

CONCLUSION=unknown
HEAD_SHA=unknown
NAME=unknown
if ! command -v gh >/dev/null 2>&1; then
  CONCLUSION=skipped
elif HEAD=$(git rev-parse --verify 'HEAD^{commit}' 2>/dev/null) && [[ "$HEAD" =~ ^[0-9a-f]{40}$ ]]; then
  HEAD_SHA=${HEAD:0:7}
  if RESULT=$(
    python3 - "$HEAD" "$WAIT" <<'PY'
import json
import subprocess
import sys
import time
import unicodedata

head, wait = sys.argv[1:]
fields = "conclusion,headSha,status,name,databaseId"
deadline = time.monotonic() + 300
run_id = None
name = "unknown"


def fetch(args):
    remaining = deadline - time.monotonic()
    if remaining <= 0:
        raise TimeoutError
    result = subprocess.run(
        ["gh", "run", *args, "--json", fields], check=True, timeout=min(30, remaining),
        stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
    )
    if time.monotonic() >= deadline:
        raise TimeoutError
    return json.loads(result.stdout)


try:
    while True:
        if run_id is None:
            runs = fetch(["list", "--commit", head, "--limit", "1"])
            if runs == []:
                conclusion = "no_run"
                break
            if not isinstance(runs, list) or len(runs) != 1:
                raise ValueError
            run = runs[0]
        else:
            run = fetch(["view", str(run_id)])
        if not isinstance(run, dict) or run["headSha"] != head:
            raise ValueError
        current = run["databaseId"]
        if type(current) is not int or current <= 0 or (run_id is not None and current != run_id):
            raise ValueError
        run_id = current
        if not isinstance(run["name"], str):
            raise ValueError
        cleaned = "".join(c for c in run["name"] if not unicodedata.category(c).startswith("C")).strip()
        if not cleaned:
            raise ValueError
        name = cleaned
        if run["status"] == "completed":
            conclusion = run["conclusion"]
            if conclusion not in ("success", "failure", "cancelled", "timed_out", "skipped",
                                  "neutral", "action_required", "stale", "startup_failure"):
                raise ValueError
            if conclusion == "skipped":
                conclusion = "run_skipped"
            break
        if run["status"] not in ("queued", "requested", "waiting", "pending", "in_progress") or run["conclusion"] not in ("", None):
            raise ValueError
        if wait == "0":
            conclusion = "in_progress"
            break
        time.sleep(min(10, max(0, deadline - time.monotonic())))
except (TimeoutError, subprocess.TimeoutExpired):
    conclusion = "timeout"
except (OSError, subprocess.CalledProcessError, KeyError, TypeError, ValueError):
    conclusion = "unknown"
print(conclusion)
print(name)
PY
  ); then
    CONCLUSION=${RESULT%%$'\n'*}
    NAME=${RESULT#*$'\n'}
  fi
fi

case "$CONCLUSION" in
  success | in_progress | skipped) EXIT=0 ;;
  *) EXIT=1 ;;
esac
if [ "$JSON" = "1" ]; then
  META_SHA="$HEAD_SHA"
  if [ "$META_SHA" = unknown ]; then META_SHA=$(emit_git_sha "$SKILLS_ROOT"); fi
  META_BLOCK=$(emit_meta_block "$SKILLS_ROOT" "$(emit_iso_ts)" "$META_SHA" "default")
  printf '{%s,"ci":{"conclusion":"%s","head_sha":"%s","name":"%s","exit":%d}}\n' \
    "$META_BLOCK" "$(json_escape "$CONCLUSION")" "$(json_escape "$HEAD_SHA")" "$(json_escape "$NAME")" "$EXIT"
else
  case "$CONCLUSION" in
    success) printf '✓ CI green — %s @ %s\n' "$NAME" "$HEAD_SHA" >&2 ;;
    in_progress) printf '⊝ CI in progress — %s @ %s (use --wait to poll)\n' "$NAME" "$HEAD_SHA" >&2 ;;
    skipped) printf '⊝ gh CLI not installed — skip\n' >&2 ;;
    failure) printf '✗ CI FAILED — %s @ %s\n' "$NAME" "$HEAD_SHA" >&2 ;;
    *) printf '? CI status %s — %s @ %s\n' "$CONCLUSION" "$NAME" "$HEAD_SHA" >&2 ;;
  esac
fi
exit "$EXIT"
