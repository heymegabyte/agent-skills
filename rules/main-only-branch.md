---
last_reviewed: 2026-10-06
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

Feature branches are exceptional: conflicting simultaneous work, particularly experimental work, or a task intentionally benefiting from isolation. Keep the reason explicit and integrate verified work when appropriate; do not require experimental work to merge before it is ready.

Use isolated worktrees when concurrent processes would conflict. Persistent fleet runs use detached worktrees from origin/main and publish with an ordinary fast-forward push. Serialize conflicting work for one repository, while allowing different repositories to run concurrently. Retain failed or dirty worktrees for recovery; remove only verified completed work.

## End every prompt 100% committed + pushed (verify, don't assume)

- Before declaring any turn DONE, every repository the turn touched has a CLEAN working tree AND zero unpushed commits — nothing stranded local-only or on an unpushed worktree branch. Committed-but-not-pushed is NOT done.
- VERIFY, never assume: run `git status -sb` on each touched repo at end of turn — it MUST show a clean tree and the branch not ahead of its upstream (`↑0`). A dirty tree or `↑N` at end of turn is an incomplete turn, not a cosmetic detail (the silent-`↑N`-accumulation symptom).
- Isolated worktree: commit all changes, then fast-forward-push the branch so its work lands on `origin/main` (directly, or via the worktree's merge). A worktree branch left `↑N` ahead of its own remote is stranded work — push it — even when the commits already reached `main` by another path.
- Covers the app/site/worker repo AND any `~/.agentskills` / `install.doctor` / config repo edited for meta-work in the same turn — leave none dirty or unpushed.
- Sole exception: a deliberately-retained dirty/failed worktree for recovery, with the reason stated. Never silent stranded work. Never force-push to resolve an `↑N`.

Canonical fleet details: [control-plane/FLEET.md](../control-plane/FLEET.md).
