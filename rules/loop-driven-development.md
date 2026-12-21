---
last_reviewed: 2026-12-21
superseded_by: null
name: "loop-driven-development"
priority: 2
pack: "ai"
triggers:
  - "loop-driven development"
  - "/loop"
  - "recurring iteration"
  - "iterative loop"
  - "loop arc"
  - "doctrinal extraction sweep"
  - "audit-and-fix cycle"
  - "convergence loop"
  - "infinite loop"
  - "self-cancel"
paths:
  - "CONVERGENCE_*.md"
  - "converge*.sh"
  - "ralph*.md"
---

# Loop-Driven Development

Every loop MUST terminate. Give each local run a finite budget, testable outcome and named owner. Preserve the full requested outcome across checkpoints.

## Before starting

- Record the request, starting revision, existing changes, acceptance checks, elapsed time limit, pass ceiling and no-progress limit.
- Honor user and host limits. For an otherwise unspecified local run, start with three passes or 30 minutes and reassess after two stalled passes.
- Run the completion checks first. Inspect what they cover and verify that stale, missing or incorrect outputs would fail.
- Resume from the latest verified checkpoint. Check active job handles and worktree ownership before starting anything twice.
- Treat schedules as separate resources. A request for iterative work alone grants no permission to install recurring jobs.

## During each pass

1. Pick the highest-value unresolved outcome. Give the whole change to one owner and run independent changes in parallel where supported.
2. Reproduce the gap, implement the fix, run focused tests and verify the integrated user journey. Recheck shared dependencies after integration.
3. Record progress when behavior changes, verification closes a gap or new evidence changes the next action. A commit alone proves none of these.
4. For a live job, poll the same handle. An observation timeout leaves its status unknown. Check authoritative state before retrying.
5. If stalled, identify the cause and try an independent approach. Limit retries to safe operations within budget. Preserve any partial effects.
6. Keep follow-ups tied to evidence and authorization. For convergence audits requiring two clean passes, refresh evidence independently on both.

## Stop and resume

- **Complete** only when fresh evidence covers every required outcome. For an app, verify the deployed revision and required production journeys.
- **Checkpoint** when a local limit is reached. Include the last verified revision, pending work, failures, job handles and next safe action.
- **Blocked** requires a real dependency. Identify what would unblock progress and continue independent work. Follow host rules for goal status.
- **Cancelled** means the user or controlling host stopped the work. Respect that immediately and report any pending side effects.
- Stop only owned local jobs within authority. Verify cancellation before reporting it. Leave unrelated schedules and persistent goals alone.
- Pass and time limits bound a local run. Continue a persistent goal under its own rules. Never write a completion sentinel for partial work.

## Example handoff

> The checkout test now passes locally. Production verification is pending. Resume by checking the recorded deployment ID and rerunning the smoke test against that release.

## Related guidance

- [[monitor-orchestration]] for ownership and progress reporting
- [[verification-loop]] for acceptance evidence
- [[parallel-multi-swarm-orchestration]] for independent changes and workspace lifecycle
