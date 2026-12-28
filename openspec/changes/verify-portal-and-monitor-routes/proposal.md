## Why

Disabled local MCP registrations remain visible. An authenticated portal can still fail individual upstream grants. Legacy Healthchecks instructions assume management keys exist and confuse ping URLs with the API origin.

## What Changes

- Retire redundant direct registration examples. Require per-client evidence and preserve unique access.
- Route inventory through a scoped read-only CLI. Separate reporting, administration and job pings.

## Impact

Shared operator guidance and generated mirrors only. No provider grant, machine policy or portal changes.
