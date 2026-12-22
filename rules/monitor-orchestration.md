---
last_reviewed: 2026-12-21
superseded_by: null
name: "monitor-orchestration"
priority: 1
pack: "core"
triggers: []
paths:
  - "*"
---

# Monitor Orchestration and Completion

Track the complete user request through implementation, integration and verification. Keep task ownership and status visible when work spans multiple agents, jobs or sessions.

## Decompose and assign

1. Read the request, applicable instructions, current state and acceptance criteria. Check whether a previous run already owns any of the work.
2. Map independent outcomes, dependencies, shared resources and blockers. Use one owner per change through verification.
3. Dispatch independent changes concurrently where authorized and feasible. Give each owner the scope, exclusions, interfaces and evidence required.
4. Continue useful foreground work on separate paths. Reassess blocked tasks as new information arrives. Follow [[agent-selection]] and [[parallel-subagent-economy]].

## Monitor execution

- Record each job handle, owner, starting revision, workspace, requested outcome and expected side effects. Keep raw output in a controlled location.
- Prefer completion notifications. When a status check is needed, query the original handle. An observation timeout leaves execution status unknown.
- If a handle disappears, reconcile the authoritative service state and existing outputs before retrying. A stale lock, transcript or intent to run proves no live activity.
- Distinguish failure of one worker from failure of the whole session. Reconcile writes and retry safe operations within budget. Preserve [[agent-permission-discipline]].
- Verify an ownership transfer was accepted and the prior writer stopped. Inspect the resulting diff and evidence before closing the handoff.
- Report meaningful progress, elapsed time, completed outcomes, remaining scope and concrete blockers. Answer status questions while preserving the user's objective.

## Respond to follow-ups

- Apply corrections and changed constraints promptly. A question about progress or reasoning alone does not cancel the work or authorize a new action.
- Evaluate repeated requests against the original outcome. Identify actual gaps before recording a shortcoming. Distinguish healthy iterative work from unresolved requests.
- Capture reusable lessons in the appropriate project or shared rule. Keep credentials, private transcripts and temporary job identifiers out of durable guidance.

## Known shortcomings

1. Partial delivery of a multi-part request calls for a requirement checklist with fresh evidence for each outcome.
2. Deferred items can disappear during handoff. Carry every unresolved obligation and dependency into the next checkpoint.
3. External blockers can hide independent work. Continue unaffected changes and report the specific missing prerequisite.
4. A design or specification can outlive its implementation. Verify actual behavior on the required surface.
5. Repeated audits can generate more reports than repairs. Connect each confirmed finding to an owner, action and verification.
6. Repeated prompts can indicate a missed outcome. Re-read the request before repeating a previous response.
7. A brief rebuild request can span several independent workflows. Identify shared inputs before parallel execution.
8. Corrections during execution can be lost. Reconcile the latest instructions with work already in progress.
9. Generic assignments can duplicate effort. Match the role to required capabilities and check for overlapping writes.
10. Long loops can obscure the stop condition. Apply [[loop-driven-development]] and distinguish checkpoints from verified completion.
11. Imported guidance can duplicate existing rules. Preserve attribution, verify applicability and consolidate overlapping instructions.
12. Adjacent findings can displace the requested work. Preserve the full original scope and track secondary changes separately.
13. A failed connection can leave a worker active. Check the existing handle and any partial effects before replacing it.
14. Narrow searches can miss real functionality. Check aliases, generated code, tests and runtime behavior before declaring a feature absent.
15. Sending a message cannot prove that an agent acted on it. Confirm receipt, inspect implementation and test the integrated result.
16. Repeated status reports can conceal stalled work. Compare the verified baseline and remaining scope before claiming progress.

## Context recovery

- Read large trackers and logs in relevant windows. Check resolved paths and size before loading linked output. Summarize durable facts and reference the original evidence.
- Verify any oversized-read hook in the current client before relying on it. A hook on one tool cannot bound unrelated shell output or other clients.
- At context pressure, preserve the current revision, ownership, live handles, verification results and pending actions in the project checkpoint. Resume from fresh state.

## Integrate and close

- Review the plan and reconcile each returned change with current requirements. Run focused and integrated verification. Route repairs to the responsible owner.
- Verify the tested tree and any required deployment, running version and real user journey. Record skipped checks and release blockers explicitly.
- Follow the host's lifecycle controls for cancellation, pause and completion. Clean up only confirmed idle task-owned resources after preserving unpublished work.

Plan review and verification practices draw on [Superpowers](https://github.com/obra/superpowers) by Jesse Vincent under the MIT license.
