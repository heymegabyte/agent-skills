## Why

The documented UUID functions are missing. UUIDv7 order varies within a millisecond, Node cannot strip constructor parameter properties and malformed headers silently change identity. The cache rewrites a stale or invalid value on every hit.

## What changes

- Implement the UUID utilities and test monotonic generation within one module instance.
- Parse a single structured string or compatible unquoted key. Validate generated prefixes against the same boundary.
- Decode cached responses before optional renewal. Make default lookups read-only and document migration for callers relying on the former sliding expiration.
- Move in-source examples to an offline suite for the published template. Reconcile the UUID rule with executable examples.

## Impact

Preserve exports, the generator default and the optional TTL argument. Existing ambiguous headers now fail validation. The cache is suitable for immutable completed responses only.
