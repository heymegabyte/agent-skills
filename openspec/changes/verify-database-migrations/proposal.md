# Verify database migrations and connection choices

## Why

The guides mix incompatible relation APIs, assume the migration runner finds nested SQL and route every GET to a replica. That can omit migrations and serve obsolete data after a write.

## What changes

- Align the Drizzle example with the project release candidate, its generated layout and one migration owner.
- Separate external database transport, replica consistency and result caching. Exercise failure and cleanup paths.

## Impact

Two database guides and an offline regression suite. No database, provider configuration or application release changes.
