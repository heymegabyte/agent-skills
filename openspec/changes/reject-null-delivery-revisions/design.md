## Decision

Enforce the Git revision constraint in both shared delivery schema patterns.
The compiler and reconciler already validate the schema before reporting success.
Keep existing pattern errors and permit pending only on fields that already allow it.

## Evidence

[Git update-ref](https://git-scm.com/docs/git-update-ref) reserves zero for missing refs.
The repository reconciliation helper already rejects that sentinel.
The offline trace validator checks consistency. Live reconciliation still requires a remote observation.
