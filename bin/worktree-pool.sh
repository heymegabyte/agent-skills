#!/usr/bin/env bash
# Manage bounded, reusable worktrees for local agent execution.
set -euo pipefail

ACTION="${1:-status}"
ARG="${2:-}"
ROOT=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
cd "$ROOT"
POOL_DIR=".claude/worktrees"
POOL_FILE=".claude/.worktree-pool"
LOCK_DIR=".claude/.worktree-pool.lock"
MAX_LINKED="${AGENT_SKILLS_MAX_LINKED_WORKTREES:-12}"
UPSTREAM="refs/remotes/origin/main"

fail() {
  printf '[worktree-pool] %s\n' "$*" >&2
  exit 1
}

[[ "$MAX_LINKED" =~ ^[1-9][0-9]*$ ]] || fail "The linked worktree budget must be a positive integer."

linked_count() {
  git worktree list --porcelain | awk '/^worktree / { n++ } END { print (n ? n - 1 : 0) }'
}

pool_state() {
  python3 - "$POOL_FILE" "$@" <<'PY'
from pathlib import Path
from datetime import datetime, timezone
import json
import os
import sys

path, action, *args = sys.argv[1:]
file = Path(path)
pool = json.loads(file.read_text()) if file.exists() else {}
if action == "status":
    for name, state in sorted(pool.items()):
        print(f"{name}: {state['status']} {state.get('label', '')}".rstrip())
    sys.exit()
if action == "free":
    for name, state in sorted(pool.items()):
        if state["status"] == "free":
            print(name)
    sys.exit()
name, *values = args
if action == "get":
    print(pool.get(name, {}).get("status", "unknown"))
    sys.exit()
now = datetime.now(timezone.utc).isoformat()
if action == "add":
    pool[name] = {"status": "free", "path": values[0], "created": now}
elif action == "acquire":
    pool[name].update(status="in-use", label=values[0], acquired_at=now)
elif action == "release":
    pool[name].update(status="free", released_at=now)
    pool[name].pop("label", None)
    pool[name].pop("acquired_at", None)
elif action == "remove":
    pool.pop(name, None)
temporary = file.with_suffix(".pending")
temporary.write_text(json.dumps(pool, indent=2) + "\n")
os.replace(temporary, file)
PY
}

clean_and_integrated() {
  local path="$1"
  local changes nested
  changes=$(git -C "$path" status --porcelain --untracked-files=normal --ignored=matching) || return 1
  [[ -z "$changes" ]] || return 1
  nested=$(git worktree list --porcelain | awk -v prefix="worktree $ROOT/$path/" 'index($0, prefix) == 1')
  [[ -z "$nested" ]] && git -C "$path" merge-base --is-ancestor HEAD "$UPSTREAM"
}

lock_pool() {
  mkdir -p .claude
  mkdir "$LOCK_DIR" 2>/dev/null || fail "Pool state is locked by another operation."
  trap 'rmdir "$LOCK_DIR"' EXIT
}

case "$ACTION" in
  init)
    lock_pool
    count="${ARG:-2}"
    [[ "$count" =~ ^[1-9][0-9]*$ ]] || fail "A positive pool size is required."
    mkdir -p "$POOL_DIR"
    for ((index = 1; index <= count; index++)); do
      name="pool-$index"
      path="$POOL_DIR/$name"
      [[ -d "$path" ]] && continue
      (
        allocation_lock="$(git rev-parse --path-format=absolute --git-common-dir)/agent-worktree-allocation.lock"
        mkdir "$allocation_lock" 2>/dev/null || fail "Another allocator reserved repository worktree capacity."
        trap 'rmdir "$allocation_lock"' EXIT
        [[ $(linked_count) -lt "$MAX_LINKED" ]] || fail "Repository worktree budget reached ($MAX_LINKED). Reuse or retire finished worktrees."
        git worktree add -b "worktree-$name-$(date +%s)-$$" "$path" "$UPSTREAM" >&2
      )
      pool_state add "$name" "$path"
    done
    ;;
  acquire)
    lock_pool
    for name in $(pool_state free); do
      path="$POOL_DIR/$name"
      clean_and_integrated "$path" || continue
      git -C "$path" merge --ff-only "$UPSTREAM" >&2
      pool_state acquire "$name" "${ARG:-agent-$$}"
      printf '%s\n' "$ROOT/$path"
      exit 0
    done
    fail "No idle, integrated worktree is available."
    ;;
  release)
    lock_pool
    name=${ARG##*/}
    [[ "$name" =~ ^pool-[1-9][0-9]*$ && $(pool_state get "$name") == "in-use" ]] \
      || fail "A leased pool worktree is required."
    path="$POOL_DIR/$name"
    [[ "$ARG" == "$path" || "$ARG" == "$ROOT/$path" ]] || fail "The path does not identify the leased worktree."
    clean_and_integrated "$path" || fail "Preserved $path because it contains unpublished or local work."
    if [[ $(pool_state free | wc -l | tr -d ' ') -ge 2 ]]; then
      git worktree remove "$path" || fail "Git refused to retire $path."
      pool_state remove "$name"
    else
      pool_state release "$name"
    fi
    ;;
  cleanup)
    lock_pool
    for name in $(pool_state free); do
      path="$POOL_DIR/$name"
      if clean_and_integrated "$path" && git worktree remove "$path"; then
        pool_state remove "$name"
      else
        printf '[worktree-pool] Retained %s\n' "$path" >&2
      fi
    done
    ;;
  status)
    printf 'Linked repository worktrees: %s / %s\n' "$(linked_count)" "$MAX_LINKED"
    pool_state status
    ;;
  *)
    fail "Usage: worktree-pool.sh {init|acquire|release|status|cleanup} [arg]"
    ;;
esac
