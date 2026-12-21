## Why

Post Vision uses Better Auth at its canonical HTTPS origin. The legacy helper reverses the callback path and can send shared credentials directly to a Worker managed by native sync. This crosses the selected property boundary and risks a partial deployment.

## What Changes

Identify the protected property before secret input, broker reads, network probes or provisioning. Provide the approved console checklist only. Leave other legacy Workers unchanged.

## Capabilities

### Modified Capabilities

- oauth-provisioning: Keep Post Vision out of legacy credential and sign-in commands.

## Impact

The agent helper, provisioning instructions and isolated regression tests. No change to credentials, service grants, Workers, login flags or the shared runtime.
