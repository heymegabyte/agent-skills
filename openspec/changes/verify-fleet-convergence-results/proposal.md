# Verify fleet convergence results

## Why

The summary always returned success even for empty fleets or incomplete preserved repositories. The bootstrap also replaced malformed manifests and treated directories as files. The result could mislead operators about which artifacts were usable.

## What Changes

- Inspect the same nine artifacts after bootstrap and in read-only mode.
- Preserve malformed manifests, expose incomplete repositories and isolate write failures.
- Make generated disclosure dates and trace identifiers meaningful across future runs.

## Impact

The local CLI reports incomplete results with a nonzero exit. Existing valid files remain authoritative. No deployments, provider calls or fleet runs are required for the offline verification.
