---
name: github-actions-manual-only
description: Use when choosing a CI runner or checking an authorized one-off workflow_dispatch against the manual-only policy.
priority: 2
pack: core
triggers:
  - "GitHub Actions"
  - "workflow_dispatch"
  - "CI runner"
paths:
  - ".github/workflows/**"
  - "scripts/**"
last_reviewed: 2026-12-14
superseded_by: null
---

# GitHub Actions is manual only

Run required checks locally or on an approved runner independent of GitHub Actions.
This applies to every applicable revision, including direct main changes and PRs.
Use the project's own commands, pinned inputs and reporting requirements.
Recurring checks belong on approved independent schedulers. Keep provisioning,
builds, previews, releases, monitoring, recovery and identity independent of Actions.

Keep Actions disabled at the repository level, including on new repositories.
For an authorized one-off, verify that automatic and mixed-trigger workflows
remain disabled and that the target supports manual dispatch only. If isolation
cannot be guaranteed, use an independent runner. Enable only the necessary
repositories for the run. Coordinate concurrent users, wait for terminal
results, then restore and verify disabled settings even after failures.
Reconcile unknown outcomes before retrying.

## Main-only LiteLLM publishing

Brian authorized the agent-skills repository to keep Actions enabled for `litellm-skills.yml` on pushes to main. Preserve this single automatic workflow and its main-only environment. Other repositories and workflows retain their existing defaults.

## Manual dispatch

Check minimal token permissions, trusted runners and full commit SHA pins for external actions. Keep untrusted inputs out of shell source.
Only an AI agent may explicitly request an exceptional, authorized run of
parallel commands through manual `workflow_dispatch`. Use an existing reviewed
job with fixed commands and a bounded input set. Confirm the workflow exists on the default branch. Inspect the requested ref too. Record the reason, exact
revision, authorized scope, concurrency limit and run ID. Reconcile each command
and retain results. Match the run’s `head_sha` to the approved commit before accepting evidence. Do not create a general shell interface or grant new access.

No automatic triggers, including push, PR, schedule, release, webhook or chained
workflow events. No standing Actions runners, deployment credentials, required
checks, release jobs or recovery paths that depend on Actions. The same policy
applies to hosted and self-hosted Actions. Do not dispatch to satisfy a routine
check, compensate for an unavailable runner or bypass an approval.

## Keep every required check

When replacing legacy automation, inventory commands, selection rules, cadence,
thresholds, secrets references and evidence retention. Verify the replacement
on the same revision, including a known failure, before an authorized cutover.
Do not silently remove existing checks, disable enforcement or claim that a
documentation update changed a live workflow.

Record the source revision, commands, runner, timestamps, exit codes and
redacted artifact locations. Missing, incomplete or failed required checks
block release. Distinguish an inapplicable check from a missing prerequisite.
See [conditional gates](conditional-ci-gates.md) and the
[release procedure](../08-deploy-and-runtime-verification/ci-cd-pipeline.md).
