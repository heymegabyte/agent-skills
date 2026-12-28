## Why

The template entry point promises all helpers but drops createProviderRegistry. Static validation skips the entry point, allowing silent drift in copied projects.

## What Changes

- Restore the missing public value and verify all utility declarations against explicit named re-exports.
- Exercise actual Node imports and reject static fixtures with wrong paths, names or type markers.

## Impact

High priority for template consumers. Keep the existing API, aliases and dependencies. The validator uses the installed parser without executing template files.
