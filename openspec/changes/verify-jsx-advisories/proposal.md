## Why

The JSX style check searches source text, including examples in strings. Its diagnostic also generalizes one reported failure into a React guarantee. The key check misses UUIDs generated during rendering.

## What Changes

- Preserve existing advisory IDs and severity. Match JSX syntax and explain what the findings actually establish.
- Test direct key generation, plain styles, attribute exemptions and code-like text.

## Capabilities

### New Capabilities

- `verify-jsx-advisories` covers scoped JSX diagnostics.

## Impact

Only the two Semgrep rules and their test fixtures change. No application styles or keys are rewritten.
