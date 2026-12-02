## Why

The scheduled graph coordinator records a context checkpoint before dispatch. When a terminal worker leaves an in-progress completion report, the scheduler retains the report and checkout but has no checkpoint binding the two. A later operator must reconstruct the handoff manually.

## Scope

Capture a post-turn context checkpoint for an exit-zero graph worker with a verified host graph receipt and an incomplete completion report. Bind it to the exact retained checkout and a sanitized coordinator-owned evidence copy. The scheduler's existing incomplete-report publication gate remains authoritative. Timeout or indeterminate execution requires separate reconciliation.

## Priority and dependencies

High priority for production task-runner handoffs. Reuse the existing durable-state lock, context manifest schema and graph admission identity. Add a fixture that verifies evidence lookup and rejection of changed source.
