## Decisions

- Match the Stripe guide and require explicit intent for the specific Square flow. Avoid unsourced fee comparisons.
- Use a validated, persisted payment operation and [Square idempotency](https://developer.squareup.com/docs/build-basics/common-api-patterns/idempotency). Keep provider secrets and authoritative totals off the client.
- Pass the exact subscription URL and raw text to the [SDK verifier](https://developer.squareup.com/docs/webhooks/step3validate). Acknowledge only after durable intake. Resolve current status before fulfillment.
- Distinguish scheduled [cancellation](https://developer.squareup.com/reference/square/subscriptions-api/cancel-subscription) from confirmed cancellation and payment receipts from charitable acknowledgments.

## Verification limits

Tests extract the actual examples and use synthetic server operations, Fetch requests and an injected verifier. They exercise input boundaries and handling, without qualifying the Square SDK on Workers, contacting Square or sending receipts.
