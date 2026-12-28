---
last_reviewed: 2026-12-27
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

## Honest no-change is a valid pass — a converged loop stops, it does not manufacture work

Once a recurring or convergence loop has swept its high-value surfaces, the correct output is **honest no-change**, often for many consecutive passes, until new code or evidence lands. (Brian correction, swarml.ink scan-loop 2026-12-27, after the loop shipped a marginal test-lock every fire by rotating into ever-more-obscure internal scaffolding past genuine convergence.)

- **Terminate the recurring job at honest no-change — do not leave it re-firing.** When a loop you own reaches genuine honest-no-change, CANCEL its recurring schedule (its cron / `/loop` job) rather than returning no-change and letting it wake again next interval. A converged loop that keeps firing every N minutes only burns tokens re-confirming convergence and tempts marginal-work manufacture. Re-create it deliberately when new code or evidence makes fresh work likely. Cancel ONLY loops you own and have verified converged; leave unrelated or distinct-mandate schedules running. (Brian directive, swarml.ink 2026-12-27 — "when and if you ever get to 'Honest no change', then you should terminate the loop.")
- A converged loop that finds nothing clearing the confidence bar **reports honest no-change and ends the pass** — it does not keep itself "productive" by rotating into ever-more-obscure or lower-value surfaces to ship a change every fire. Shipping something every single pass is the manufacture-activity smell, not diligence.
- The terminus is "no genuine ≥0.8 in-scope improvement remains." This does NOT conflict with [[effort-budget-not-a-stop-condition]] (which forbids deferring a GENUINELY confident idea for effort/budget/verification): mis-classifying marginal sub-threshold busywork AS a confident improvement, just to avoid a no-change pass, is the opposite failure this guards against.
- Judge value by the SURFACE, not mere test-provability. A mutation-provable lock on internal meta-scaffolding the loop had to dig for is usually marginal; reserve new activity for surfaces whose correctness a real user or operator outcome depends on. "I found a fresh un-examined file" is not by itself a license to ship.
- When genuinely unsure the next idea clears the bar, prefer honest no-change and say so plainly. A re-prompt on the same surface surfaces anything truly missed; a manufactured marginal change cannot be un-shipped.
- Record convergence in the loop's own ledger/checkpoint so the next pass resumes at "converged — expect no-change" rather than re-mining the same exhausted vein.

## Example handoff

> The checkout test now passes locally. Production verification is pending. Resume by checking the recorded deployment ID and rerunning the smoke test against that release.

## Related guidance

- [[monitor-orchestration]] for ownership and progress reporting
- [[verification-loop]] for acceptance evidence
- [[parallel-multi-swarm-orchestration]] for independent changes and workspace lifecycle
