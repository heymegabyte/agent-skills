## Why

The version probe invokes an updater. The prepare script overwrites existing hooks. Log rotation reports success after failed moves. The cost helper prints binding details and inaccurate static quotas without measuring usage.

## What Changes

- Make version inspection read-only, protect managed hooks and rotate private logs reliably.
- Report configured binding counts and official pricing references without exposing identifiers or confusing configuration with measured cost.
- Check working-directory and error handling of the documentation and manifest wrappers.

## Impact

Only local tooling and its documentation change. No provisioning, publication of customer data or account writes are required.
