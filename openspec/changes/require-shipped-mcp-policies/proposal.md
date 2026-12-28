## Why

Deleting a shipped pruning policy silently disables its comparison. Unsupported selector fields can also suggest restrictions the checker never enforces. Some policy comments describe obsolete reversal commands or disabled branches absent from the source.

## What Changes

- Require the eight existing policy files when inspecting their server directories.
- Reject unsupported fields and inconsistent name selector declarations.
- Correct policy guidance and record exact counts without changing tool access.

## Impact

Static validation and registry generation share the policy check. Uncurated servers can still omit a policy. Runtime permissions and exposed tool names stay unchanged.
