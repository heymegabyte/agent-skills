## Why

The root scripts omit 75 Node files and three Python files. A direct run exposed three broken operational evaluation cases and a Linux checkout test that expects atomic directory exchange on macOS. The evaluator passed a literal readiness result that fails the current integrity check.

## What Changes

- Discover root test files for catalog runs. Keep hydration, routing and dedicated environment checks separately addressable.
- Require a named runnable command for each exception and fail on stale exceptions.
- Build the operational readiness result from a disposable checkout. Preserve the archived evaluation unchanged.
- Exercise portable checkout guards everywhere supported and real atomic exchange on Linux.

## Impact

High priority for source verification. The catalog requires the tools used by the added local tests. Installed consumer commands and live services stay unchanged.
