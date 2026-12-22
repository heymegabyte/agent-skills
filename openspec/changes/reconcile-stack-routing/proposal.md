## Why

Legacy Angular scaffolding and a Vue prerenderer contradict the React delivery policy. Package scopes differ across the shared workspace. Cloudflare deployment and generation guidance assumes capabilities that require verification.

## What Changes

- Route new surfaces to shared React components and isolate legacy maintenance.
- Resolve package names from published metadata, guard generation constraints and verify platform decisions against the actual runtime.

## Impact

Eleven routing and delivery rules. Existing routing metadata and historical incidents remain available. No deployment or migration runs during this documentation change.
