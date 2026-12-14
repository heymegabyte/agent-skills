## Why

Without a pinned indexer the entire graph canary skips. Its line reader accepts unrelated request IDs, extra replies and envelopes with conflicting outcomes.

## What Changes

- Exercise the real stdio handler against temporary fixtures on every test run, including a rejected tool call.
- Match replies by request ID and validate every result envelope before inspecting graph data.
- Give fixture Git writes the same isolated environment as the graph commands.

## Impact

Only the graph test harness changes. No external service or graph installation is needed for protocol checks.
