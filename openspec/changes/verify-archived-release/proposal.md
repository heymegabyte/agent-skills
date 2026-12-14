# Reconcile archived SDK release observations

## Why

The historical blocker schema accepts independent run IDs and URLs. Existing tests separately check the delivery trace and one blocker, leaving cross-file substitutions undetected.

## What Changes

- Compare the two blocked observations and track their relationship to the later publication.
- Verify the release identity, controlled consumer commit and raw lock bytes against the checked-in evidence.
- Exercise negative controls on isolated copies and preserve all original snapshots.

## Impact

The new offline test reads repository files only. It cannot establish current registry availability, hosted build success or production adoption.
