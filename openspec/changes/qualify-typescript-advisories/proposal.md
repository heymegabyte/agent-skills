## Why

Text-only matching treats documentation strings as declarations and misses nested calls and uppercase build names. A fixed list in the fixture runner can silently omit new rules.

## What Changes

- Match TypeScript syntax before checking declaration names or direct JSON casts.
- Verify every local rule file against its paired fixture and detect incomplete pairs.
- Document the scope of each warning and how to validate the rules locally.

## Capabilities

### New Capabilities

- `qualify-typescript-advisories` covers TypeScript warning precision and fixture inventory.

## Impact

Local warning rules, their TypeScript examples and the shared runner change. Severity and release policy stay unchanged.
