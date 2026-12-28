# Verify durable job examples

## Why

The Inngest guide mixes two function signatures and reads fields the event omits. The Workers approval sender uses a different event type from its waiting step. Either error breaks a copied example.

## What changes

- Keep Inngest v4, Cloudflare Workflows and Queues distinct. Use explicit triggers, stable business IDs and per-message outcomes.
- Replace automatic charges and email with validated reconciliation and a correlated approval example. Keep scheduled work limited to monitoring.
- Exercise the published examples in offline tests. Preserve provider checks as explicit release work.

## Impact

Two architecture guides and one local test suite. No deployed services, billing actions, email, dependencies or account changes.
