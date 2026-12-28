---
last_reviewed: 2026-10-27
superseded_by: null
name: "event-sourced-build-progress"
priority: 3
pack: "ai"
triggers:
  - "build event"
  - "stream"
  - "oneprompt"
  - "projectsites.dev"
  - "incremental preview"
paths:
  - "concern:ai-features"
---

# Event-Sourced Build Progress

Derive progress from durable events emitted by the actual build. Distinguish draft previews, passing tests, publication and verified production behavior.

## OnePrompt streaming build and fast preview

- Show the cached, precompiled theme.tools/Storybook shell as a draft. Report work as it starts. Avoid speculative completion percentages.
- Run independent work concurrently once inputs are defined. Assign one owner per change. Use a single assembler for shared manifests and ordered writes.
- Validate typed section and asset results. Apply compatible content patches without recompiling when supported. Rebuild and retest affected code and dependencies.
- Validate each patch against a stable target and expected base revision. Reject stale writes and retain the last valid preview on failure.
- Keep preview content on an isolated origin in a restricted iframe. Validate message origins and payloads. Keep production credentials outside the preview.
- Preserve navigation and focus across updates. Respect reduced motion and keep animation independent of build progress. Measure actual preview latency.

## Event contract

- Reuse the existing shared schema and producer. Validate a strict discriminated union on `type` with Zod before persistence and before applying remote updates.
- Require a schema version, `buildId`, unique `eventId`, monotonic per-build `seq`, timestamp and relevant attempt, producer and feature identifiers.
- Validate nonnegative integer counts, bounded names, safe artifact references and accepted base/result revisions. Exclude prompts, secrets and raw diagnostics.
- Scope reads, writes and subscriptions to authorized tenants and builds. Reject unknown versions explicitly and preserve a migration path for older events.

## Event types

- `build.started` records the accepted attempt. `agent.started` and `agent.completed` identify the work unit and validated result.
- `file.changed` and `component.generated` point to accepted artifacts. `preview.updated` identifies the revision actually rendered.
- `tests.started` and `tests.completed` identify the suite, revision, passed, failed and skipped counts and evidence.
- `publish.completed` records the promoted release. Track verification separately. Declare success only after the intended outcome is verified.
- `build.failed` records a safe reason code. Use explicit cancellation and success outcomes. Reject conflicting terminal transitions for the same attempt.

## Append-only discipline

- Use a per-build Durable Object or equivalent coordinator. Persist event ID, payload and sequence atomically before broadcasting.
- Deduplicate repeated IDs and reject conflicting payloads. Append corrections as new events. Apply approved retention, snapshots and deletion controls.
- Replay reconstructs state without dispatching work. Keep external effects behind separate idempotent execution records.

## Reconnect and verify

- Deliver by SSE or WebSocket. Resume from the last applied sequence. Buffer concurrent arrivals during catch-up and ignore acknowledged duplicates.
- On a gap fetch missing durable records before advancing. If history expired, fetch a verified snapshot with its sequence and replay later records.
- Test disconnects, stale patches, duplicates, out-of-order messages, failed persistence, unauthorized subscriptions and late events after termination.
- Reuse the producer and consumer contracts in the owning shared package. Verify reconstructed state against stored artifacts and actual deployment receipts.
