## Why

The observer still expects an attempt number as the last part of a receipt ID. Current IDs include a process ID and a UUID, so one GitHub run can generate several failures in the report.

## What Changes

- Match the three fleet receipt formats against the repository and observed GitHub run ID before limiting history.
- Preserve local observations without a matching GitHub result.
- Reject malformed observations and timestamps that depend on the observer's timezone.
- Include pending and requested work, stale runs and startup failures.
