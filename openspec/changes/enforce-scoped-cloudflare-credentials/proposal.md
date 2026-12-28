## Why

A synthetic zone run with a legacy key and email sent both authentication headers. The MCP runner has the same fallback. Setup checks and inventory still request the quarantined key.

## What Changes

- Require a scoped token for live Cloudflare requests and keep local manifest generation available.
- Align the baseline, configuration example and inventory with the scoped credential contract.
- Test legacy-only inputs, mixed credentials, missing tokens, dry runs and request isolation.

## Capabilities

### New Capabilities

- `enforce-scoped-cloudflare-credentials` applies token-only authentication across the hardener, stdio adapter and setup checks.

## Impact

Operators relying on the old key pair need a scoped token. No live account, zone, credential or service changes.
