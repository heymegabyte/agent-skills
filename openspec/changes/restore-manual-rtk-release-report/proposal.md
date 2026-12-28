## Why

The Node LTS update in 216e811c removed the RTK release comparison. The manual report can pass without noticing a new stable release or missing declared archives.

## What Changes

Restore the read-only probe and make it runnable locally. Compare all installer targets for both declared releases even when upstream advances. Report unknown stable tags for compatibility review.

## Impact

High priority for offline provisioning. Requires GitHub release metadata and the existing installer manifest. Keep the workflow manual and preserve active and staged pins.
