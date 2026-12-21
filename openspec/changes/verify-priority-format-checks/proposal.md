## Why

The priority gate reads a single source line with a regular expression. It misses portable skills and duplicate declarations, accepts decimal values through numeric coercion and rejects integers followed by comments.

## What Changes

- Check the router's decoded YAML values across canonical and portable sources.
- Test inline comments, malformed values, aliases and incomplete catalog reads.
- Keep the CLI's report mode and make unknown options explicit errors.

## Capabilities

### New Capabilities

- `verify-priority-format-checks` covers catalog-wide numeric priority checks.

## Impact

The priority command shares the router's Python and PyYAML prerequisites. No stored priorities or router behavior change.
