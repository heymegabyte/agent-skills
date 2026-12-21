---
name: "Stripe Billing"
description: "Take payments with Stripe Checkout and Link. Manage SaaS subscriptions, seats, donations, tax, metered usage, entitlements, invoices, refunds and disputes."
updated: "2026-12-21"
---

# Stripe Billing

## Payment routing

Follow [payment policy](../rules/payments.md). Use Stripe with Link enabled by default for subscriptions, donations and one-time payments. Use [Square](square-payments.md) only on explicit request and record `emdash.square_requested: true` in the package manifest.

- Use [Connect](https://docs.stripe.com/connect) for marketplace transfers and approved Express payouts, [Terminal](https://docs.stripe.com/terminal) for in-person payments and the existing Medusa integration for stores that manage inventory and orders.
- Verify the legal entity, Stripe account, mode and environment. Account setup, live activation, payouts and paid Atlas formation require distinct authority.
- Verify [Stripe Link](https://docs.stripe.com/payments/link) in payment method settings and exercise an eligible checkout. Availability depends on the transaction and customer.

## Pricing models

### SaaS products

- An example USD catalog before tax includes a free application tier, Pro at $50 monthly or $480 annually, and Enterprise with a negotiated contract. Show “$480 billed annually, equivalent to $40/month” and the $120 annual saving.
- For enterprise invoices, agree on collection method, due date, purchase order, billing contact, currency and access policy before issuing an invoice. Keep free access independent of paid subscription state.
- For [licensed seats](https://docs.stripe.com/billing/subscriptions/quantities), compute the authoritative billable count from membership records. At $12 per seat per month, eight seats cost $96 before tax. Serialize changes per subscription item and reconcile late membership events.
- Preview [prorations](https://docs.stripe.com/billing/subscriptions/prorations) and decide how to handle unpaid invoices before reducing quantities. Reuse the preview's proration timestamp for the confirmed update. A credit can reduce a later invoice without returning money to the payment method.

The following TypeScript fragments share a server-side Stripe client supplied by the application. Validate inputs with the project's Zod schemas. Resolve account, subscription and item IDs from the authenticated tenant. Persist an operation ID before the first attempt and reuse it only for identical retries.

```typescript
import Stripe from 'stripe';

async function updateSeats(
  stripe: Stripe, subscriptionId: string, itemId: string, seats: number,
  previewTime: number, operationId: string,
) {
  if (!Number.isSafeInteger(seats) || seats < 1) throw new RangeError('Invalid seat count');
  return stripe.subscriptions.update(subscriptionId, {
    items: [{ id: itemId, quantity: seats }],
    proration_behavior: 'create_prorations',
    proration_date: previewTime,
  }, { idempotencyKey: operationId });
}
```

### Stripe Tax

- Verify the seller's obligations and [registrations](https://docs.stripe.com/tax/registering) with the responsible owner. Recording a registration in Stripe alone does not register a business with a tax authority.
- Configure product tax codes, customer location collection and inclusive or exclusive pricing per [Stripe Tax for subscriptions](https://docs.stripe.com/tax/subscriptions). A default tax behavior can apply when a Price leaves it unspecified.
- Enable `automatic_tax: { enabled: true }` on applicable Checkout Sessions after setup. Test missing addresses and tax calculation failures. Show the actual tax and total before confirmation.

### Nonprofit donations

- Offer $10, $25, $50, $100, $250, $1,000 and a custom amount where appropriate. Present a clear one-time option and an explicit monthly choice. Confirm amount, currency and frequency.
- Use [customer-chosen amounts](https://docs.stripe.com/payments/checkout/pay-what-you-want) for eligible one-time Checkout flows. For recurring gifts, validate the amount in minor units on the server and use a supported recurring Price. Enforce campaign bounds.
- Confirm organizational eligibility and receipt wording with the owner. Donation status alone cannot establish deductibility or tax treatment.

## Integration workflow

### 1. Create products and prices

- Reconcile existing [Products and Prices](https://docs.stripe.com/products-prices/how-products-and-prices-work) by account, environment, stable catalog key, currency, amount and interval before creating anything. Persist the selected IDs and retain historical mappings.
- Create a new Price for an amount change. Decide how existing subscriptions migrate. Keep sandbox and live mappings separate.
- Use [idempotency keys](https://docs.stripe.com/api/idempotent_requests) on POST operations. Compare stored state after an ambiguous timeout. Preserve local operation history beyond Stripe's key retention period.

### 2. Create a hosted Checkout Session

Authenticate the actor, verify billing permissions and protect the mutation against cross-site requests. Accept only a plan choice from the browser. Reject unexpected fields. Load the active price catalog, Stripe Customer, trusted HTTPS origin and pending checkout attempt from the server. Reuse an eligible open session and prevent duplicate subscriptions.

```typescript
interface BillingContext {
  readonly prices: { monthly: string; annual: string };
  readonly customerId: string;
  readonly origin: string;
  readonly attemptId: string;
  readonly collectTax: boolean;
}

function checkoutParams(plan: unknown, context: BillingContext): Stripe.Checkout.SessionCreateParams {
  if (plan !== 'monthly' && plan !== 'annual') throw new Error('Unknown plan');
  const origin = new URL(context.origin);
  if (origin.protocol !== 'https:' || origin.origin !== context.origin) throw new Error('Invalid billing origin');
  return {
    mode: 'subscription',
    customer: context.customerId,
    client_reference_id: context.attemptId,
    line_items: [{ price: context.prices[plan], quantity: 1 }],
    automatic_tax: { enabled: context.collectTax },
    success_url: origin.origin + '/billing/return?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: origin.origin + '/pricing',
  };
}

async function hostedCheckout(stripe: Stripe, plan: unknown, context: BillingContext) {
  const session = await stripe.checkout.sessions.create(checkoutParams(plan, context), {
    idempotencyKey: context.attemptId,
  });
  if (!session.url) throw new Error('Hosted Checkout URL unavailable');
  return { sessionId: session.id, url: session.url };
}
```

- Persist the returned session ID with the attempt before redirecting. On return, verify ownership and fetch current status server-side. A redirect alone cannot establish payment.
- Use [Checkout's dynamic payment methods](https://docs.stripe.com/payments/payment-methods/dynamic-payment-methods) with Link enabled. Omit `customer_creation` in [subscription mode](https://docs.stripe.com/api/checkout/sessions/create). When automatic tax needs a new address, configure approved customer address updates and collection.
- For one-time payments use `mode: 'payment'` with separate one-time Prices and operation IDs. Keep promotion codes limited to approved offers.

### 3. Brand Checkout

Use [Checkout appearance settings](https://docs.stripe.com/payments/checkout/customization/appearance) for the intended account and mode. Preview the business name, uploaded logo, colors, contrast and return flow. Confirm the seller shown to customers before changing shared branding.

### 4. Verify and process webhooks

For snapshot events at `/webhooks/stripe`, preserve the unmodified request body. Use the destination's signing secret and [Stripe signature verification](https://docs.stripe.com/webhooks/signature). This fragment uses asynchronous Web Crypto in a Worker.

```typescript
async function verifyEvent(stripe: Stripe, request: Request, signingSecret: string) {
  const signature = request.headers.get('Stripe-Signature');
  if (!signature) throw new Error('Missing Stripe signature');
  return stripe.webhooks.constructEventAsync(
    await request.text(), signature, signingSecret, undefined, Stripe.createSubtleCryptoProvider(),
  );
}
```

1. Return 400 for invalid payloads or signatures. Reject wrong modes and unexpected connected accounts. Keep bodies, credentials and private data out of logs. Validate supported event objects against the pinned API version.
2. Atomically record the event and pending work in D1. Enforce uniqueness on `(event_id, source)` and bind work to the account, mode and tenant. Return 2xx after durable acceptance. Return 5xx on transient storage failure so delivery can retry.
3. Process [duplicate and unordered events](https://docs.stripe.com/webhooks) safely. Reconcile current Stripe objects, deduplicate each business effect and retry unfinished jobs. A received event does not prove processing finished.
4. For [Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment.md?ui=full-page), reconcile `checkout.session.completed`. Wait for confirmed settlement on delayed methods and handle `checkout.session.async_payment_succeeded` and `checkout.session.async_payment_failed`. Model authorized free and trial flows separately.
5. For [subscriptions](https://docs.stripe.com/billing/subscriptions/webhooks), reconcile `invoice.paid` with active status and the correct billing period. Handle payment failure, authentication required, subscription updates and deletion. Apply the documented grace or revocation policy.

### 5. Cancellation, refunds and disputes

- Offer the [customer portal](https://docs.stripe.com/billing/subscriptions/customer-portal) or equivalent cancellation controls. Follow the fleet's 30-day cancellation rule using the relevant billed item's period and paid invoice. Distinguish immediate cancellation from [period-end cancellation](https://docs.stripe.com/billing/subscriptions/cancel).
- Within the policy window calculate the approved unused amount once. Account for [invoice credits](https://docs.stripe.com/billing/customer/balance), previous refunds and disputes before issuing a [refund](https://docs.stripe.com/refunds). Avoid double compensation. Reconcile pending, failed and completed refunds.
- Automate the applicable risk and [dispute](https://docs.stripe.com/disputes) policy with idempotent operations, evidence deadlines and monitored failures. Apply USD thresholds only to USD amounts. Check for an existing dispute before refunding.
- Send approved receipts via Amazon SES following [email delivery policy](../rules/email-deliverability.md). Retry delivery independently of payment processing.

## Donation page design

Pair the cause and verified impact figures with the amount, frequency, fees and final total. Support accessible controls, private dedications and an anonymous public display option.

### Donation goal and progress

Aggregate confirmed donations by campaign and currency. Reconcile refunds and reversals against a durable ledger. Keep the actual raised amount visible when progress exceeds the goal. Avoid calculating a percentage without a positive goal.

```typescript
function donationProgress(raised: number, goal: number) {
  if (![raised, goal].every(Number.isSafeInteger) || raised < 0 || goal <= 0) {
    throw new RangeError('Expected nonnegative minor units and a positive goal');
  }
  return { raised, goal, percentage: Math.min(100, (raised / goal) * 100) };
}
```

### Post-donation flow

Show pending or confirmed status accurately. Send a receipt once per confirmed gift, using approved tax language. Respect communications consent for campaign updates. Record only approved analytics fields and keep donor identities and payment details private.

## Conversion and pricing psychology

- Test plan count, ordering, annual savings and Link adoption against a measured baseline. Separate checkout starts, settled purchases and subsequent refunds.
- Use verified popularity, impact and scarcity claims. Explain renewal, cancellation and limits before confirmation. Avoid preselected recurring gifts, hidden fees and guilt-based copy.

## Billing meters

- Create a [meter](https://docs.stripe.com/api/billing/meter/create) once with an event name, customer mapping, value key and aggregation. Attach a metered recurring Price to the subscription. Distinguish licensed seat quantities from usage.
- Persist usage durably before acknowledging it. Deliver from a retryable outbox. For the default mapping, report a Stripe Customer ID and a whole-number string. Reuse a unique event identifier for retries and retain a durable local ledger beyond the [deduplication window](https://docs.stripe.com/api/billing/meter-event/create).
- Use `POST /v1/billing/meter_events` for standard ingestion. [High-throughput event streams](https://docs.stripe.com/billing/subscriptions/usage-based/recording-usage-api) have a separate v2 flow. Check timestamp limits, asynchronous error events and usage summaries before finalizing invoices.

```typescript
async function recordCall(stripe: Stripe, customerId: string, eventId: string, occurredAt: number) {
  return stripe.billing.meterEvents.create({
    event_name: 'api_call',
    identifier: eventId,
    timestamp: occurredAt,
    payload: { stripe_customer_id: customerId, value: '1' },
  }, { idempotencyKey: eventId });
}
```

## Entitlements

Create features with stable lookup keys and attach them to Products. On [entitlement summary updates](https://docs.stripe.com/billing/entitlements.md?dashboard-or-api=api), refresh the customer's complete active set. Page through the [list endpoint](https://docs.stripe.com/api/entitlements/active-entitlement/list) and persist the reconciled result. Enforce tenant access on the server. Keep temporary lookup failures distinct from a confirmed missing feature.

```typescript
async function hasFeature(stripe: Stripe, customerId: string, key: string) {
  for await (const item of stripe.entitlements.activeEntitlements.list({ customer: customerId })) {
    if (item.lookup_key === key) return true;
  }
  return false;
}
```

## Agentic commerce

Choose the supported [agent or seller integration](https://docs.stripe.com/agentic-commerce) and verify eligibility, protocol and version. Embedded Checkout alone does not implement ACP. Confirm the merchant, item, amount, currency and scope of authorization. Require renewed approval for changes outside that scope. Keep card data, API credentials and Checkout client secrets out of agent messages. Reconcile payment server-side.

## Metronome

[Compare Metronome with Stripe Billing meters](https://docs.stripe.com/billing/subscriptions/usage-based/compare-metronome) for negotiated commitments, multidimensional usage and contract pricing. Choose one authoritative usage ledger and invoice owner. Reconcile a test period before migration.

## Key locations and testing

Use [scoped project bindings](../05-architecture-and-stack/shared-api-pool.md) for `STRIPE_SECRET_KEY` and the endpoint-specific `STRIPE_WEBHOOK_SECRET`. Only publishable keys belong in public client configuration. Keep [sandbox and live credentials](https://docs.stripe.com/keys) separate.

Run [Billing tests](https://docs.stripe.com/billing/testing) with synthetic customers. Cover invalid signatures, repeated and out-of-order delivery, delayed payment, failed renewal, cancellation, refunds, disputes, meter retries and entitlement pagination. Verify one ledger effect per business operation. Never charge real customers for validation.

## SaaS business strategy

### Self-service and enterprise

Measure time to first value and onboarding completion for self-service users. For assisted sales, track implementation effort, contract activation, renewal dates and expansion. Define the event and observation window for each metric.

### Metrics and pricing experiments

Align [MRR and churn definitions](https://docs.stripe.com/billing/subscriptions/analytics) with the reporting configuration. Separate recurring revenue from cash receipts and one-time donations. Track retention, acquisition cost and activation by cohort. Treat target values and [pricing models](https://stripe.com/resources/more/saas-pricing-models-101) as hypotheses to test against actual customer outcomes.
