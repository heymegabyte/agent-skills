## Why

The dead-path checker can miss inline and single-quoted YAML declarations, silently omit portable skills and reject the router's initial unknown stack.

## What Changes

- Parse metadata with the adjacent router and collect literal fingerprint values from Python syntax.
- Preserve the report schema and separate operational failures from findings.

## Capabilities

### New Capabilities

- `verify-dead-path-audit` covers catalog discovery and fingerprint vocabulary checks.

## Impact

The local audit needs Python 3 with PyYAML, already used by the router. No external service or release is required.
