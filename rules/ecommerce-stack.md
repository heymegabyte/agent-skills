---
last_reviewed: 2026-06-29
superseded_by: null
name: "ecommerce-stack"
priority: 3
pack: "ecommerce"
triggers:
  - "ecommerce"
  - "shop"
  - "cart"
  - "checkout"
  - "medusa"
paths:
  - "concern:ecommerce"
---

# E-commerce Stack

Use Medusa for catalog, cart, inventory, checkout and order workflows. Check the existing integration before changing a live store.

## Mandate

- Trigger on variants, stock, fulfillment, multi-item checkout, returns and wholesale orders. A single SKU can still require inventory.
- For subscriptions or a standalone payment without commerce state, follow [payments](payments.md).
- Keep one order authority. Use supported modules, workflows and APIs. Never write directly to Medusa tables or mirror the cart into D1.

## Frontend pairing

- Use React 19, Vite and `@theme.tools/ui` under [frontend policy](frontend-stack.md). Use shared catalog and checkout components.
- For Medusa v2, verify the installed `@medusajs/js-sdk` version. Configure the backend URL and intended publishable key and sales channel.
- Treat browser prices, discounts, stock and customer identifiers as untrusted. Recalculate totals and check access on the server.
- Use the existing Medusa Admin for operators. Restrict staff access separately from storefront access.

## Payment integration

- Default to the Medusa Stripe provider with Link where supported. Use Square only when explicitly requested for that channel.
- Verify compatibility, currency, capture, cancellation and refund support before adopting a different adapter.
- Verify the configured provider route receives payment events. Keep a single owner for payment reconciliation.

- Follow [webhook handling](webhook-receiver-architecture.md) for custom receivers. Verify signatures and reconcile duplicates and delayed events.
- Confirm the authorized order and payment state before fulfillment. Never infer success from a browser redirect.
- After an uncertain checkout, inspect the cart, order and payment before retrying. Prevent duplicate charges and shipments.

## Deployment

- Qualify the supported Node runtime and PostgreSQL version. Check Neon connectivity, migration safety and rollback before rollout.
- Verify worker processes and Redis modules for the selected deployment. A Redis client needs a compatible endpoint and protocol.
- Test R2 compatibility with the chosen file provider, including private assets. Verify admin and storefront origins independently.

## Secrets and observability

- Match database, session, token and provider secrets to the installed configuration. Resolve values through approved bindings or the broker.
- Keep admin keys, payment secrets and session material server-side. Verify access without printing credentials.
- Record failures and state transitions with opaque correlation IDs. Exclude payment details, addresses and raw webhook payloads.

## Verification

- Use isolated test credentials and fixtures for declined payments, inventory races, abandoned checkout, duplicate delivery and refunds.
- Confirm the right order, payment, inventory and fulfillment outcomes. Check cross-tenant denial and distinguish test receipts from live orders.
