# Verify scheduled graph dispatch and retained evidence

## Why

- Error-marked index results can pass a status-only check. Reopening a prompt after hashing it can change the dispatched objective.
- Preparation consumes the lease while the gateway uses the original timeout. Verification ignores the returned state digest and can accept an outdated observation.

## What Changes

- Check run identity, time budget, index response and prompt before dispatch. Bound reads and use one prompt snapshot.
- Bind verification to the latest retained checkpoint, complete evidence and the saved run state. Reject repeat retention from an old checkpoint.

## Impact

- High priority for the local fleet scheduler. Verification callers must pass the state digest already emitted in the retention receipt.
- Preserve evidence after an interrupted turn without extending dispatch authority. Use isolated repositories and a fixture gateway for verification.
