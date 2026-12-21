## Why

Preparation runs an existing listener and reports the downloaded release even when the installed worker differs.
Registration then treats a freshly prepared worker as a failed registration.

## What Changes

- Share archive verification, serialize preparation with registration and probe only disposable verified binaries.
- Require exact worker contents before reuse. Preserve unknown or registered directories.

## Capabilities

### New Capabilities

- `verify-runner-preparation` validates Linux runner preparation and the handoff to explicit registration.

## Impact

Only control-plane runner setup and offline tests change. GitHub Actions remains disabled.
