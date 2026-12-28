## Why

The audit replaces authored routing values from a dated table and gives unmatched entries wildcard paths. The router treats wildcard paths as eligible in every project. A malformed header can also acquire a second header during an in-place write.

## What Changes

- Make the audit a read-only preview by default, with explicit application and a check exit status.
- Fill only missing routing fields using matching checkout metadata and conservative fallbacks.
- Use only an unambiguous target pack membership for a new claim.
- Validate the complete plan first. Preserve original document bytes and permissions when adding fields.

## Impact

Only the audit command and isolated tests change. To write additions, pass `--apply`. Source skills and rules remain unchanged in this change.
