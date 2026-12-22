## Why

The session hook removes every line containing mise or shorthands, silently hiding valid change identifiers such as fix-promise-handling. It also discards the first remaining line, cannot distinguish failure from an empty list and emits unbounded owner output.

## What Changes

- Read structured lists from OpenSpec and the ownership CLI and render only checked fields.
- Report unavailable, empty, incomplete and truncated results independently.
- Keep the reminder available outside projects and when tooling fails.

## Impact

Session startup remains read-only. No claims, provider calls or project files are created by the hook.
