# Agent resilience brief templates

Use these templates with `rules/agent-resilience-discipline.md`. Fill in the scope and evidence before handing work to another owner. Exclude credentials and private response bodies.

## Assign a change

```text
Owner and authorized outcome: [owner, acceptance criteria, boundaries]
Repository and starting revision: [path, commit, existing local changes]
Read the affected source and reproduce the failure before editing.
First coherent change: [files, dependencies, expected result]
Verify with [command and expected observation]. Save the result and next step.
Record external operation identifiers. Treat missing acknowledgements as unknown.
```

## Resume interrupted work

```text
Last verified revision and worktree: [commit, path, checkpoint]
Inspect staged, unstaged and untracked changes. Preserve edits by others.
Verify current files against [expected result and checks].
External effects: [confirmed, absent or unknown, receipt reference]
Reconcile unknown outcomes before retrying. Confirm authority and retry safety.
Remaining work: [missing changes, integrated checks, evidence destination]
```
