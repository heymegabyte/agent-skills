## Why

A native Alpine Linux fixture failed atomic activation because musl did not export renameat2. The switch also accepted unmanaged checkout aliases that destination inspection rejects.

## What Changes

- Keep atomic exchange available on supported Linux ABIs without a libc wrapper.
- Check active and rollback aliases against private retained revisions and reject changes during preparation.

## Capabilities

### New Capabilities

- `verify-linux-exchange` covers Linux exchange availability and checkout identity.

## Impact

Only explicit checkout switches change. This work authorizes no activation against a live fleet checkout.
