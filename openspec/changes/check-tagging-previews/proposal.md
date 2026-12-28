## Why

The CLI issued the same example trace and container for every caller. The CLI and library invented a preview header when none was supplied.

## What Changes

- Omit unavailable values and reject malformed version 00 trace context.
- Identify the consent payload as an offline preview.

## Impact

Callers can no longer rely on placeholder values in missing fields. No server container is contacted.
