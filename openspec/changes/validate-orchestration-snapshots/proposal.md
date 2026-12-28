## Why

The published run schema rejects context checkpoints produced by the runtime. Validation skips phase evidence values, upper bounds, nullable types and completion requirements. Invalid or contradictory records can appear ready to resume.

## What Changes

- Reconcile the schema with the checkpoint, task and release records. Validate the supported schema keywords against real runtime snapshots.
- Apply the contract at the persistence boundary and ship its dependencies with the context runtime.
- Keep relational checks for evidence, time, task and receipt integrity in the run verifier.
