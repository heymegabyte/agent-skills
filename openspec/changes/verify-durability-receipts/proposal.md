## Why

The task 10.2 simulation labels each fault successful unconditionally. Its schema accepts contradictory counts and the release probe can fail for the wrong reason.

## What Changes

- Check the six transitions before assigning pass status and compare submitted reports with a fresh local replay.
- Require the ordered suite, six passing outcomes, usable evidence and resumable actions in the report contract.
- Reject malformed and recomputed false receipts without editing historical evidence.

## Impact

- High priority for reproducible evaluations. Only the task 10.2 evaluator, schema and tests change.
- The current controlled fixture and run-state helpers remain the dependencies. No external service is required.
