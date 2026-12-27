---
name: repo-freshness-before-work
description: "Use before ANY material work in a git repo — always load the latest origin/main first. Fetch and check the behind-count; if behind, update or author in a fresh worktree off origin/main. Never build on a stale base."
last_reviewed: 2026-12-26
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

# Repo Freshness Before Work

Always load the latest `origin/main` BEFORE starting material work. A local checkout silently drifts behind a hyperactive shared repo; authoring on a stale base duplicates landed work, produces non-fast-forward pushes, and reverts fleet changes. Check freshness first, every time.

## The pre-work check (run it first)

- `git fetch origin main` then `git rev-list --count HEAD..origin/main` (behind) and `--count origin/main..HEAD` (ahead). Behind `0` = current; proceed.
- **Behind > 0 → do NOT author yet.** Either fast-forward the clean checkout (`git reset --hard origin/main` once local-only work is reconciled) OR author in a fresh worktree off `origin/main` (`git worktree add --detach <path> origin/main`). Never edit on the stale base.
- Dirty + behind: triage the working tree before resetting. Distinguish genuinely-unique human commits (combine via cherry-pick/rebase onto `origin/main`, skipping superseded ones) from stale regenerated/scratch drift (discard — resurrecting it reverts fleet work).
- Re-check at resume, after compaction, and before every push — a push `✅` can be stale on a hyperactive main ([[verify-against-source-of-truth]] § stale-push). Re-verify durable landing from a fresh read.

## Why (the standing lesson)

- Reference incident (agent-skills, 2026-12-26): a local clone was **2,557 commits behind** `origin/main` with 6 stale-ahead commits + 547 dirty generated files. Work had to be authored in a fresh worktree off `origin/main`; the stale base was unusable and its dirty tree would have reverted thousands of fleet commits.
- Freshness is a determinism concern, not a nicety — make it a reflex before work, like checking `git status`.

## Verify

- Before material edits: did you fetch and confirm behind-count `0`, or move to a fresh `origin/main` worktree? If you edited a behind-N checkout, that's the defect this rule exists to prevent.
