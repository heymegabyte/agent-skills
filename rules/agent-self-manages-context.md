---
last_reviewed: 2026-12-21
superseded_by: null
name: "agent-self-manages-context"
priority: 2
pack: "core"
triggers:
  - "fresh session"
  - "context window"
  - "context budget"
  - "saturation"
  - "autocompact"
  - "compact context"
  - "too long"
paths:
  - "*"
---

# Agent Self-Manages Context

Keep working within the active request as context grows. Manage recovery inside the available client and respect explicit user stops.

## Keep the working set small

- Retain the goal, constraints, decisions, open risks, ownership and next verifiable action. Keep long logs outside the conversation in approved local storage.
- Read the relevant sections of current files. Use indexes and bounded excerpts to locate evidence. Verify exact content before editing.
- Delegate independent investigations when supported and authorized. Keep each change with its owner through verification.
- On a status request, lead with shipped outcomes, remaining scope and a verified restart point. Distinguish observed progress from projections.

## Checkpoint before compaction

- Use the project handoff location or a task-owned `progress.md`. Record the revision, pending edits, checks, live handles, owners and unresolved decisions.
- Exclude credentials, private transcripts and sensitive tool output. Keep durable preferences separate from temporary recovery state.
- When supported, use native compaction. Check the active configuration. Automatic summarization and continuation depend on the client.

## Resume safely

1. Recheck current instructions, the latest user direction, working tree and running operations against the checkpoint.
2. A timeout alone cannot establish worker failure. Poll the same handle or inspect authoritative job state before retrying.
3. If the job ended, examine partial writes and external receipts. Reconcile ownership before assigning unfinished work.
4. For an oversized request, reduce the input, isolate the relevant evidence and retry the smaller step. Avoid resubmitting identical oversized content.
5. Continue independent authorized work. If a genuine blocker remains, report the exact missing dependency and preserve the restart point.

See [delegation under context pressure](delegate-when-saturated.md) and [parallel work](parallel-subagent-economy.md).
