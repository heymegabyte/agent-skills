## Why

Browser profiles disagree about which viewports are mandatory. Testing rules demand production failures and shared identities while the release policy requires safe local failures and isolated production tenants. Website checks also treat crawler behavior and automated accessibility checks as stronger evidence than they provide.

## What Changes

- Reconcile six verification rules and the browser operator with the shared viewport, isolation and evidence requirements.
- Require truthful search, accessibility, performance and security evidence.
- Preserve all 62 completion checks, the existing release thresholds and the recovery links.

## Capabilities

### New Capabilities

- `reconcile-verification-rules` defines how to apply the verification checklist across local and live runs.

## Impact

Only guidance changes. No deployment or access to a customer environment is required.
