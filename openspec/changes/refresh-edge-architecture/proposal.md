## Why

An authentication checklist exposes private credentials in configuration. The limiter caches denials, assumes unbounded keys expire, and estimates the available budget. Retrieval incorrectly treats embedding arrays as objects and trusts retrieved instructions.

## What Changes

- Correct six Worker architecture guides, preserving existing discovery triggers.
- Require verified identity, scoped storage, private credentials, bounded quota checks and explicit failure handling.

## Impact

High priority for implementers copying examples. Review depends on current SDK documentation and local fixtures. No deployments, migrations or credential changes.
