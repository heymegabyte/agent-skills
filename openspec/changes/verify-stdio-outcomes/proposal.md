# Report actual stdio and telemetry outcomes

## Why

Signal exits currently produce success, missing flag evaluations become true, RTK trace IDs disappear from local status and GA4 builders emit a deprecated consent field.

## What Changes

- Preserve driver output and exit failures.
- Validate PostHog observations and expose explicit preview and local storage results.
- Match RTK status IDs to ingestion receipts in both storage modes.
- Use the current Google Analytics consent structure across preview and library payloads.

## Impact

Feature flag callers must supply an observed boolean or variant. Driver errors become nonzero. Existing transport names, local logging boundaries and opt-in export settings remain unchanged.
