---
description: "Apply a reusable lesson to the shared source and verify authorized publication."
argument-hint: "<lesson to encode>"
disable-model-invocation: true
---

# Update shared skills

Use `$ARGUMENTS` as a proposed lesson. Inspect the source checkout, its current branch, remote, worktrees and pending changes. Check [the learning policy](../rules/prompt-as-training-signal.md). Keep project-only details in their project.

## Edit and verify

1. Describe the recurring mistake, affected behavior and a concrete acceptance check. Remove private inputs and account details.
2. Locate the canonical rule, skill, template or command. Update that source once, link related guidance and regenerate affected projections. Do not edit the installed cache directly.
3. Preserve unrelated changes. If a target has mixed edits, isolate the change or review individual hunks. Run focused checks, verify links and inspect the release diff.
4. When publication is authorized, stage only the reviewed paths or hunks. Inspect `git diff --cached --name-status` and `git diff --cached --check`. Do not include unrelated staged content.
5. Verify the resulting commit tree, then push only the intended branch under repository policy. Check the remote ref with `git ls-remote origin refs/heads/main` for main. On concurrent movement, verify ancestry and reconcile before retrying.
6. Report source path, checked revision, publication state and installed discovery separately. A local log or successful push alone cannot prove a client loaded the update.
