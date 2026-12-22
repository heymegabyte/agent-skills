# Repo Sync Policy

When shared guidance changes repository behavior, identify affected consumers during the same task. Use `repo-philosophy-sync` for authorized updates.

## Triggers

- Review stack choices, feature flag defaults, deployment policy, lint, CI and verification gates.
- Check test and documentation requirements, new skill dependencies and renamed or retired procedures.
- Compare the changed source with the consumer's actual instructions, package versions and scripts. A shared wording change alone may require no downstream edit.

## Scope

- Always evaluate `megabyte.space` and `template.projectsites.dev` when a trigger applies. Review the reference and template independently.
- Update other active consumers in the same task when authorized and affected. Record deferred work for the next visit with its reason and destination.
- Exclude archived or frozen repositories and third-party forks unless explicitly in scope. A global policy grants no new write, publish or deployment permissions.

## Sync checklist

Run the following read-only checks from each candidate repository. Record the starting revision and identify concurrent edits before making changes.

```sh
git rev-parse --show-toplevel
git rev-parse --verify HEAD
git status --short --branch
git diff --stat
git diff --cached --stat
```

- [ ] Confirm the intended checkout, branch, shared source revision and local exceptions. Preserve staged, unstaged and untracked work.
- [ ] Update affected README, architecture notes and project docs. Reconcile obsolete guidance and duplicate work items.
- [ ] Prefer an installed shared skill. Keep a project-local procedure only when the consumer needs distinct behavior.
- [ ] Align actual package scripts, tests, lint and deployment checks. Leave unrelated tooling and workflow activation unchanged.
- [ ] Run the documented consumer commands and a representative affected workflow. Record failures or missing access without claiming success.
- [ ] Inspect the final diff and status, including new files. Verify the delivered revision when publication is part of the task.

## Evidence

- Use `routing-matrix.md` to identify the owner. Consult a local sync policy only when the consumer actually provides one.
- In `LEDGER.md`, set **Repo sync performed** per consumer. Distinguish updated, verified unchanged, deferred and blocked outcomes.
- Record the target revision, commands, evidence and remaining risk. A successful check in the template cannot establish another consumer's behavior.
