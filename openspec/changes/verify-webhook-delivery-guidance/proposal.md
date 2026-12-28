## Why

The webhook example dispatches unverified Clerk payloads and performs effects before recording a claim. The social guide schedules immediate external posts with an incompatible request and treats acceptance as publication.

## What Changes

- Document verified ingress, durable deduplication, reconciliation and bounded outbound delivery.
- Separate authorized Postiz scheduling from independently verified publication.

## Capabilities

### New Capabilities

- `verify-webhook-delivery-guidance` defines the evidence required for asynchronous delivery examples.

## Impact

Two guidance modules change. The review uses isolated fixtures without external deliveries.
