# One active writer per declared path

## Context

A dispatch ID prevents duplicate execution of one task. Different tasks can still claim a directory and a file beneath it.

## Decisions

- Share the planner's exact and ancestor path comparison with the durable dispatcher.
- Reject invalid repository paths and collisions on direct dispatch and checkpoint verification.
- Report the pending dispatch ID during recovery. Process independent briefs in the same pass and retry after completion.
- Package the shared comparison in both runtimes so the standalone query CLI can load a checkpoint without importing worker execution code.

## Limits

The comparison operates on declared repository paths. It does not resolve filesystem aliases or coordinate unrelated run ledgers. Repository integration still requires the writer lease.
