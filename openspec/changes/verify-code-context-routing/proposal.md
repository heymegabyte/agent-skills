## Why

The provider contract test accepts examples and nearby fallback language as active instructions. A missing route can pass if another line mentions the expected provider.

## What Changes

- Check a single active routing section and bind each destination to its own task.
- Verify fallback and scope language where the reader needs it.
- Run mutation controls without invoking external providers.

## Capabilities

### New Capabilities

- `verify-code-context-routing` covers the structural code tool documentation check.

## Impact

Only the repository test changes. Provider installation and execution remain outside its scope.
