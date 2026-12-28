## Why

The Worker example allows inline scripts, loses concurrent KV updates and trusts a success field without checking site or action. The style guide repeats the KV recipe and recommends a shared test account.

## What Changes

- Align both guides on request validation, defensive headers and quota guarantees.
- Bound challenge verification and document a reproducible refusal matrix.
- Update stale tooling and accessibility assumptions while preserving routing.

## Capabilities

### New Capabilities

- `qualify-defensive-security-guidance` covers Worker example safety and verification guidance.

## Impact

Two source guides change. Existing deployments, keys and provider settings remain untouched.
