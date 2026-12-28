## Why

The gateway drops unnamed file events and sets up fallback directory subscriptions only once. Nested edits can remain invisible after a package tree changes. A missing root can also escape the startup error handler.

## What Changes

Recover uncertain file events with a debounced full scan. Refresh fallback subscriptions when directory structure changes and contain filesystem errors. Exercise both native events and deterministic failure cases.

## Impact

Only the local gateway watcher and tests change. The existing server interface remains compatible. No new runtime dependency or external service is required.
