#!/usr/bin/env bash
# Usage: claim-task.sh <task-name> [agent-id]
# Success prints only the repository-relative path of the published task lock.
# On failure, do not start work. Reconcile any unpublished commit before retrying.
set -euo pipefail

failClaim() {
  printf '[claim-task] %s\n' "$1" >&2
  exit 1
}

if (($# < 1 || $# > 2)) || [[ ! $1 =~ [^[:space:]] || $1 =~ [[:cntrl:]] ]]; then
  printf 'Usage: claim-task.sh <task-name> [agent-id]\n' >&2
  exit 2
fi
TASK_NAME=$1
AGENT_ID=${2-agent-$(date +%s)-$$}
if [[ ! $AGENT_ID =~ [^[:space:]] || $AGENT_ID =~ [[:cntrl:]:] ]]; then
  printf '[claim-task] Expected a single-line agent ID without colons.\n' >&2
  exit 2
fi

# Retain the existing filename convention on macOS and Linux, including option-like names.
TASK_HASH=$(printf '%s' "$TASK_NAME" | python3 -I -S -B -c 'import hashlib,sys; print(hashlib.md5(sys.stdin.buffer.read(), usedforsecurity=False).hexdigest())')
# Distinguish same-second attempts by clones using the same agent and author.
ATTEMPT=$(python3 -I -S -B -c 'import uuid; print(uuid.uuid4())')
LOCK_DIR=".agent-tasks"
LOCK_FILE="$LOCK_DIR/$TASK_HASH.txt"
ROOT=$(git rev-parse --show-toplevel) || failClaim 'A Git worktree is required.'
cd "$ROOT" || failClaim 'Cannot enter repository root.'
GIT_DIR_PATH=$(git rev-parse --absolute-git-dir)
RESERVATION="$GIT_DIR_PATH/agent-task-claim.lock"
mkdir "$RESERVATION" 2>/dev/null || failClaim 'Worktree claim busy. Check the existing reservation before retrying.'
trap 'rmdir "$RESERVATION"' EXIT

BASE=$(git rev-parse --verify HEAD) || failClaim 'An initial commit is required.'
BRANCH=$(git symbolic-ref --quiet HEAD) || failClaim 'A checked-out branch is required.'
REMOTE=$(git for-each-ref --format='%(upstream:remotename)' "$BRANCH")
DEST=$(git for-each-ref --format='%(upstream:remoteref)' "$BRANCH")
if [[ -z $REMOTE || $REMOTE == . || $DEST != refs/heads/* ]]; then
  failClaim 'Configure a remote upstream branch before claiming.'
fi

if [[ -L $LOCK_DIR || -L $LOCK_FILE || -e $LOCK_FILE ]]; then
  failClaim 'Claim path already exists or is linked.'
fi
IN_TREE=$(git ls-tree --name-only "$BASE" -- "$LOCK_FILE")
IN_INDEX=$(git ls-files -- "$LOCK_FILE")
if [[ -n $IN_TREE || -n $IN_INDEX ]]; then
  failClaim 'Task already claimed in the branch or index.'
fi

# Compare the exact push destination. Do not publish unrelated local commits or tags.
PUSH_URL=$(git remote get-url --push --all -- "$REMOTE")
if [[ -z $PUSH_URL || $PUSH_URL == *$'\n'* ]]; then
  failClaim 'Expected one push destination.'
fi
remoteMatches() {
  local observed
  observed=$(git ls-remote --exit-code --refs -- "$PUSH_URL" "$DEST" 2>/dev/null) || return 1
  [[ $observed == "$1"$'\t'"$DEST" ]]
}
remoteMatches "$BASE" || failClaim 'Upstream is unavailable or differs from HEAD. Reconcile it before claiming.'

mkdir -p "$LOCK_DIR"
TIMESTAMP=$(date -u +%Y-%m-%dT%H:%M:%SZ)
RECORD="$AGENT_ID:$TIMESTAMP:$TASK_NAME"
(
  set -C
  printf '%s\n' "$RECORD" >"$LOCK_FILE"
) || failClaim 'Cannot reserve the task path.'

# Preserve hooks and the existing index. Only undo our own unchanged lock on a failed commit.
BLOB=$(printf '%s\n' "$RECORD" | git hash-object --stdin)
if ! git add -- "$LOCK_FILE" >&2 || ! git commit --only -qm "claim: $AGENT_ID — $TASK_NAME" -m "Claim-attempt: $ATTEMPT" -- "$LOCK_FILE" >&2; then
  if [[ $(git rev-parse HEAD) == "$BASE" && ! -L $LOCK_DIR && ! -L $LOCK_FILE && -f $LOCK_FILE ]]; then
    if [[ $(git rev-parse --verify ":$LOCK_FILE" 2>/dev/null) == "$BLOB" ]]; then
      git restore --staged -- "$LOCK_FILE"
    fi
    if [[ -z $(git ls-files -- "$LOCK_FILE") && $(git hash-object --no-filters -- "$LOCK_FILE") == "$BLOB" ]]; then
      rm -- "$LOCK_FILE"
    fi
  fi
  failClaim 'Claim commit failed. No push attempted.'
fi

COMMIT=$(git rev-parse --verify HEAD)
if [[ $(git rev-list --parents -n 1 "$COMMIT") != "$COMMIT $BASE" ||
$(git diff --no-ext-diff --name-only "$BASE" "$COMMIT") != "$LOCK_FILE" ||
$(git rev-parse --verify "$COMMIT:$LOCK_FILE") != "$BLOB" ]]; then
  failClaim 'Unexpected commit content. Inspect local history before retrying.'
fi
if ! git push --quiet --no-follow-tags --recurse-submodules=no -- "$REMOTE" "$COMMIT:$DEST" >&2 \
  || ! remoteMatches "$COMMIT"; then
  failClaim "Publication unconfirmed. Reconcile local commit $COMMIT with the upstream before retrying."
fi
printf '[claim-task] CLAIMED: %s → %s (%s)\n' "$TASK_NAME" "$AGENT_ID" "$TIMESTAMP" >&2
printf '%s\n' "$LOCK_FILE"
