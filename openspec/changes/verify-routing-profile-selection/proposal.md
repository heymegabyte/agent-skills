## Why

The router test accepts six rows for seven profiles and only checks the SDK hint's destination. A missing row or swapped service and application profiles can silently pass.

## What Changes

- Require every documented profile to be reachable from the domain table.
- Verify each existing repository hint against its expected profile.
- Reject duplicate hints, ambiguous headings and silently ignored rows.

## Capabilities

### New Capabilities

- `verify-routing-profile-selection` covers profile routing guidance in the catalog.

## Impact

Only the catalog tests change. Project names remain hints subordinate to the requested work and existing architecture.
