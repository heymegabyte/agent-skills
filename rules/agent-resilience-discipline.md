---
last_reviewed: 2026-12-21
superseded_by: null
name: "agent-resilience-discipline"
priority: 2
pack: "core"
triggers:
  - "connection drop"
  - "agent brief"
  - "multi-file agent"
  - "write files"
  - "tool call order"
  - "partial work"
  - "mid-stream failure"
  - "agent resilience"
---

# Agent Connection-Drop Resilience

On 2026-06-18, Task #32 lost its connection after sixteen research calls without saving the three requested files. Save useful intermediate evidence as work proceeds.

## Before editing

- Record the repository, starting revision, task scope, owner and existing changes. Inspect `git status --short`, staged and unstaged diffs and relevant untracked files.
- Read the governing instructions and affected code. Reproduce the problem with a failing test when changing behavior.
- Save source locations, findings and the next action in the task record. Omit secrets and sensitive payloads.

## During execution

- Complete a coherent, high-priority slice first. Keep coupled edits together and label incomplete work explicitly.
- Read back the changed files and run the relevant checks. Record exact commands, results and any unresolved dependencies.
- Before an external mutation, record its intended effect and a safe correlation identifier. Retain the resulting receipt. A lost response leaves the outcome unknown.

## Recovery playbook

1. Confirm the worktree and revision. Compare current files, index and untracked paths with the initial inventory and last verified checkpoint.
2. Preserve concurrent changes. Inspect partial writes and rerun targeted checks before completing missing edits. Never reset the whole tree to recover one file.
3. Query the destination for the recorded operation. If it succeeded, verify the result. If absent, confirm retry safety and authorization before replay.
4. If uncertain, reconcile with the service owner before repeating the mutation. Continue independent checks and record the unresolved state.
5. Rerun integrated checks and update the task record with the verified revision, remaining risks and next action.

A successful write response alone cannot prove survival after a crash, publication or delivery. See [Git status](https://git-scm.com/docs/git-status), [Git diff](https://git-scm.com/docs/git-diff) and [filesystem semantics](https://nodejs.org/api/fs.html).

Use `reference/agent-resilience-discipline.md` for assignment and recovery briefs.
