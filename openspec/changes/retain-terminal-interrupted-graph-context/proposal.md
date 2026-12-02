## Why

An interrupted coordinator can lose its return value even after the worker has written a useful checkpoint. The new protected terminal receipt can establish that the worker stopped. The scheduler should use that observation to retain an exact handoff without treating incomplete execution as successful.

## Scope and dependency

Extend the existing scheduled context handoff to terminal interrupted graph runs. Require both a matching teardown receipt and a host-observed graph query before binding the in-progress report. Keep the unsuccessful coordinator exit and the publication gate. Indeterminate attempts retain their observed report with reconciliation guidance, without binding mutable worktree evidence.

## Acceptance

A failed coordinator with both receipts retains verifiable evidence and leaves remote main unchanged. A missing or foreign receipt leaves no post-turn handoff. Retained state records that the coordinator call failed and keeps a worker bundle outside publication.
