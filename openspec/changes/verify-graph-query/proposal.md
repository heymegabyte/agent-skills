## Why

A revision bundle can pass the file list check while its query process cannot load its modules. Invalid CLI requests can also invoke fallback publication before malformed input is identified.

## What Changes

- Bundle direct and transitive graph dependencies and the existing fallback publisher.
- Admit the exact publisher in the revision manifest reader.
- Validate request shape and scope before checkpoint reads. Check state and time again before returning either binding.

## Impact

- Preserve the MCP tools and fallback route, using built-in modules for the dependency-free runtime.
- Rebuild staged bundles from a single revision. Verify isolated execution with local fixtures.
