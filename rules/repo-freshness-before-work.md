---
name: repo-freshness-before-work
description: "Use when starting or resuming repository work. Verify the intended branch and remote freshness without overwriting local work."
last_reviewed: 2026-12-31
priority: 1
pack: core
triggers:
  - "up to date"
  - "latest main"
  - "stale clone"
  - "behind origin"
  - "before starting"
  - "sync repo"
paths: ["*"]
---

# Check repository freshness before work

Establish the requested base before material edits or on resume. Preserve all unpublished and unrelated work, including staged, untracked and generated files.

## Respect the requested scope

- For offline work use local evidence only. Label cached refs with their limitations and do not claim remote freshness.
- For review-only work inspect the requested revision without changing refs, index, checkout or worktrees. Query remote metadata only when authorized. Report missing evidence.
- For a pinned revision or explicit branch, honor it. Never silently redirect work to the default branch.

## Verify the base

- Check `git branch --show-current` (empty means detached), `git status --porcelain --untracked-files=all` with optional locks disabled, and `git worktree list`. Check for in-progress operations and active owners.
- Confirm the intended remote identity without logging credentials. When online, read the advertised default branch with `git ls-remote --symref "$remote" HEAD`. Never assume a branch name.
- Select the authorized target or verified remote default. Validate the branch with `git check-ref-format --branch "$target"` and confirm its exact advertised ref and SHA.
- For authorized integration, run `git fetch --no-tags "$remote" "refs/heads/$target"`. Confirm the fetched commit equals the advertised SHA and use that verified target SHA as `$base`.
- Compare `git rev-list --left-right --count "HEAD...$base"` (ahead, behind). Resolve missing history, uncertain identity or a moving target before integrating. Continue independent work.

## Choose a safe path

- If both counts are zero on the correct clean branch, continue. If strictly behind, use `git merge --ff-only "$base"` only on that clean, idle, authorized target branch after rechecking its state.
- For a dirty, busy, detached, wrong-branch, ahead or diverged checkout, leave the original intact. Preserve local commits and edits even when they look generated or obsolete.
- For authorized integration use a fresh clone or `git worktree add --detach "$path" "$base"` within the workspace budget. Apply only reviewed, approved changes and verify the resulting diff and behavior.
- Before an authorized push recheck the target SHA. If it moved, integrate again in isolation. Push without force and verify the intended result on the remote.
