## Why

Two requests to the same endpoint and client can share a token despite different scopes or audiences. Provider handles keep the first secret after rotation. Invalidating during a fetch can restore an obsolete entry.

## What Changes

- Keep tokens local to the factory instance. Bound each provider registry and replace entries on credential rotation.
- Correct audience and authentication parameters, expiration, error disclosure and invalidation behavior.
- Verify the related PKCE response boundary with local doubles.

## Impact

No tokens are requested from real providers. Reuse the returned handle for generic caching. Preserve branded errors and status fields. Do not rely on raw response bodies for diagnostics.
