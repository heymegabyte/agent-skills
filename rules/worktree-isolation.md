---
name: "worktree-isolation"
priority: 2
pack: "core"
triggers:
  - "git worktree"
  - "worktree pool"
  - "isolate the work"
  - "parallel agents"
  - "clean up worktree"
  - "remove worktree"
  - "submodule"
paths:
  - ".worktrees/**"
  - ".git"
  - ".gitmodules"
---

# Worktree Isolation (safety)

We run a worktree pool for parallel agents (`[[parallel-subagent-economy]]`) and our repos are often **submodule-bearing** (this one is). Two failure modes bite in that setup; these guardrails prevent them. Absorbed from obra/superpowers (using-git-worktrees + finishing-a-development-branch) — the net-new deltas only; the main-only auto-merge default stays per `[[main-only-branch]]`.

## Detecting isolation — the submodule trap

`GIT_DIR != GIT_COMMON_DIR` is true inside a worktree **and** inside a submodule. Before concluding "already isolated", verify:

```bash
git rev-parse --show-superproject-working-tree   # non-empty → you are in a SUBMODULE, not a worktree → treat as a normal repo
```

We just hit a submodule tracking-ref bug in CI (commit `720ec7f`); this check is the guard.

## Never fight the harness

- When a native tool (`EnterWorktree`, the pool) manages isolation, **do not** run `git worktree add` yourself — it creates **phantom state the harness can't see or manage**.
- Before creating a worktree dir, confirm it's ignored: `git check-ignore -q .worktrees` — an unignored worktree dir commits the whole tree into the repo.

## Cleanup safety (the `--force` guardrail)

- **Capture paths before `cd`** (cleanup changes directory): `WORKTREE_PATH=$(git rev-parse --show-toplevel)`.
- **Provenance-scoped:** only clean worktrees under `.worktrees/` or `worktrees/`. Everything else belongs to the host. Self-heal with `git worktree prune`.
- **Refusal ≠ `--force`.** If `git worktree remove` refuses ("contains modified or untracked files"), those files **exist nowhere else**. Never `--force` on your own initiative — show `git status --porcelain -uall`, then offer commit / move / delete. Irreversible-loss prevention.
- **Re-verify the merged tree.** A green test run only proves the tree it ran on; after merging, re-run the suite on the merged result before deleting the branch.

## See

- `[[main-only-branch]]` (auto-merge default — this rule adds the *safety*, not a new workflow) · `[[parallel-subagent-economy]]` · `[[blast-radius-minimization]]`.
- Source: [obra/superpowers](https://github.com/obra/superpowers) (using-git-worktrees, finishing-a-development-branch).
