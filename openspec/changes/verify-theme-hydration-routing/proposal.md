## Why

The schema accepts an empty route map, missing capability routes and incomplete package identifiers. The hydration test accepts extra packages and compares evidence IDs to themselves.

## What Changes

- Require the four routes used by the hydration signals and reject malformed routes, package names and policy lists.
- Check the actual map digest, package union, consumer responsibilities and request provenance for generated decisions.

## Capabilities

### New Capabilities

- `verify-theme-hydration-routing` makes routing evidence independently testable.

## Impact

The schema and offline tests change. The catalog checker still checks full membership and duplicate JSON keys. Hydration output and the installed routing map remain unchanged.
