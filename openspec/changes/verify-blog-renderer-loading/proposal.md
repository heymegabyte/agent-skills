## Why

The editorial readback adapter asks Node to load a computed path. Deno cannot analyze that call during a dry run. Node can also resolve an unexpected directory index when the named renderer file is absent. Invalid citation URLs currently trigger optional code before validation.

## What Changes

- Select one workspace renderer tree at render time. Require exact files, give loading failures module context and retain the cause.
- Check citation URLs before loading the optional renderer. Keep the retired command disabled and imports independent of theme.tools.

## Impact

Only the readback adapter and its offline regression fixtures change. Existing synchronous source and built renderer contracts remain in scope.
