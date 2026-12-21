## Boundaries

The reference stays outside packages. Use the published operations table for two local guarantees. A pending operation with the expected fingerprint can be claimed once. A confirmed refund can queue one receipt per scoped provider refund ID.

## Decisions

- Distinguish authorization, durable claims and provider outcomes. A local claim cannot prove external success.
- Use a reserved, case-sensitive operation prefix. Bind values and handle zero rows as a reason to inspect state.
- Keep [cancellation](https://docs.stripe.com/billing/subscriptions/cancel) separate from refunds. Check paid items and prior credits.
- Preserve explicit authority before [Stripe closure](https://docs.stripe.com/api/disputes/close) or [Square acceptance](https://developer.squareup.com/reference/square/disputes-api/accept-dispute).
- Use a [transactional outbox](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html) for receipt work. Reconcile uncertain sends separately.

## Verification

Exercise the documented SQL in temporary SQLite databases. Check scope, conflicting inputs, duplicate claims, unknown outcomes, invalid identifiers and repeated success events. Verify the package still excludes checkout-only material.
