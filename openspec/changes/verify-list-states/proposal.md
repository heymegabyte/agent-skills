# Handle empty and loading states

## Why

The old test skipped a missing empty view and the sample showed an endless spinner without submission handling.

## What changes

The guide SHALL distinguish pending, failed, filtered and successful reads, ignore obsolete responses and guard duplicate saves.

## Impact

Verify the distributed reference with local fixtures and browser checks.
