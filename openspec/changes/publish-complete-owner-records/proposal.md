## Why

Exclusive creation prevents a second creator from overwriting the first. It still exposes an incomplete ownership record while the writer serializes it to disk. A failed write can strand a truncated claim. A linked record can also misreport ownership from another checkout.

## What Changes

- Publish a complete staged record only when the destination is absent.
- Reject indirect records without altering them or their targets.
- Exercise failed writes and concurrent ownership in disposable directories.

## Capabilities

### New Capabilities

- `publish-complete-owner-records` defines publication and recovery for the ownership CLI.

## Impact

The CLI requires hard links in the local change directory. Existing JSON records and transfer history remain compatible.
