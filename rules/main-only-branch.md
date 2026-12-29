---
last_reviewed: 2026-12-29
superseded_by: null
name: "main-only-branch"
priority: 1
pack: "core"
triggers: []
paths:
  - "*"
---

# Main is the normal working branch

Run all required checks locally or on an approved independent runner. Follow the [manual-only GitHub Actions rule](github-actions-manual-only.md) for exceptional AI-triggered parallel commands. A push does not establish verification or deployment.

Update main safely, perform work, run appropriate checks, commit and push. Do not impose PR-only development, branch protection or feature branches as the default. Existing master defaults may be migrated deliberately. Never force-push main or discard another process's edits.

Keep only `main` on each project. For release compatibility, concurrent work or experiments that need isolation, document the exception and when to revisit it. Integrate verified work when ready.

Use isolated worktrees when concurrent processes would conflict. Persistent fleet runs use detached worktrees from origin/main and publish with an ordinary fast-forward push. Serialize conflicting work for one repository, while allowing different repositories to run concurrently. Retain failed or dirty worktrees for recovery; remove only verified completed work.

- Before retiring a branch, check its current tip, pull requests, deployed references and active worktrees. Preserve ongoing work and unrelated edits.
- Reconcile unique changes with the current implementation. Verify the result, push normally, and prove that the published `main` includes the tip. An empty merge that discards unresolved changes does not count.
- Remove only the verified branch at the reviewed revision. If its tip moves, stop and review the new commits. Keep a record of the original revision for recovery.

## End every prompt 100% committed + pushed (verify, don't assume)

- **Land every round on `origin/main`, not just the session branch (Brian directive, 2026-12-27).** A prompt round is complete only when its verified commits are on `origin/main`. When working in an Emdash/linked worktree on a per-session branch, INTEGRATE at closeout by fast-forward — confirm `git merge-base --is-ancestor origin/main HEAD`, then `git push origin HEAD:main` — never end a round with work stranded only on the worktree/feature branch. If `origin/main` diverged, `git fetch origin main` and reconcile (merge/rebase, preserving others' commits) before the push. Never force-push main. This fires at the END OF EVERY ROUND automatically, like the commit+push itself — it is not a step to wait for a human to request.
- For authorized delivery, review `git status -sb`, inspect the index and stage only owned changes. Preserve unrelated work and report outstanding changes or delivery restrictions.
- After an ordinary push, run `git fetch origin main` then `git merge-base --is-ancestor HEAD FETCH_HEAD` in each delivered checkout. Require both commands to succeed. Local status alone can be stale.
- On divergence or failed checks preserve the worktree and reconcile before retrying. Verify the integrated commit separately after a squash or cherry-pick. Never force-push main.

Canonical fleet details: [control-plane/FLEET.md](../control-plane/FLEET.md).
