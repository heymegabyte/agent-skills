---
name: "Square Payments"
description: "Use only for explicitly requested Square payments, POS, donations, subscriptions, refunds and webhooks. Stripe with Link is the default."
updated: "2026-12-21"
---

# Square Payments

## Provider choice

Use Stripe with Link enabled by default under the [payment policy](../rules/payments.md). Require an explicit Square request for the exact flow and record `emdash.square_requested: true` in the project's package.json. A package flag alone cannot establish consent.

- Route donations, small orders, recurring charges, metered billing, invoicing, tax and marketplace transfers through [Stripe billing](stripe-billing.md) by default. Use Stripe Terminal for in-person sales without a Square request.
- A Square POS request covers the named physical checkout. Keep [Stripe with Link](https://docs.stripe.com/payments/link) for online checkout unless that flow also explicitly requests Square.
- For a hybrid store, use distinct credentials, endpoints and provider-scoped ledger records. Atomically bind an order to one provider before charging. Never retry an uncertain charge through a second provider.
- Existing equipment, nonprofit status, expected ticket size, geography and wallet preferences alone do not change routing. Check the requested provider supports the merchant, country, currency and method.

## Pricing and donation amounts

- Verify [Square fees](https://squareup.com/us/en/payments/our-fees) against the merchant's actual agreement, channel, country and plan. Record the source date and assumptions. Never promise a nonprofit discount or savings.
- Show approved preset amounts and a custom option within configured bounds. Use impact labels and goal progress only with verified figures, dates and allocation evidence. Reconcile progress with settled funds and refunds.
- Show currency, total and frequency before confirmation. Keep one-time giving available. Require affirmative consent to the exact recurring terms and any optional contribution. Clear consent when terms change.

## Environment and merchant selection

- Resolve an explicit `sandbox` or `production` setting server-side. Reject unknown values and mixed credentials. Match the browser script, application ID, access token, location, API host and webhook subscription to one environment.
- Sandbox uses `https://sandbox.web.squarecdn.com/v1/square.js` and `https://connect.squareupsandbox.com`. Production uses `https://web.squarecdn.com/v1/square.js` and `https://connect.squareup.com`. Load only the selected script.
- Expose only public application and location IDs to the browser. Keep `SQUARE_ACCESS_TOKEN` and `SQUARE_WEBHOOK_SIGNATURE_KEY` in [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/). Store the exact registered notification URL alongside the subscription configuration.
- Use the appropriate [access token](https://developer.squareup.com/docs/build-basics/access-tokens) and least-privilege [OAuth grants](https://developer.squareup.com/docs/oauth-api/overview) for connected sellers. Verify the merchant and intended active [location](https://developer.squareup.com/reference/square/locations-api/list-locations), currency and capabilities. A lone result cannot establish the intended recipient.
- Pin and test a [Square API version](https://developer.squareup.com/docs/build-basics/versioning) in the `Square-Version` header. Match the installed client and webhook schema. Record the tested version and qualify upgrades in Sandbox.

## Web Payments SDK

Follow the [Web Payments SDK](https://developer.squareup.com/docs/web-payments/overview) on a secure origin. Apply Square's current [content security policy](https://developer.squareup.com/docs/web-payments/content-security-policy) for the selected environment and methods. Test script, style, frame and connection directives under the enforced application policy. Resolve conflicts before release without weakening script protections.

1. Use `window.Square.payments(applicationId, locationId)`, create `await payments.card()` and attach the card to a mounted, labelled container. Destroy the instance on unmount. Keep card numbers and security codes inside the SDK.
2. Request a short-lived server quote bound to the visitor, campaign, currency and exact total. Show the quote and obtain confirmation before tokenization.
3. For a buyer-initiated [one-time card charge](https://developer.squareup.com/docs/web-payments/take-card-payment), call `card.tokenize(verificationDetails)` with the quoted decimal amount string, `currencyCode`, buyer-provided `billingContact`, `intent: 'CHARGE'`, `customerInitiated: true` and `sellerKeyedIn: false`.
4. Require an OK result with a token. Send the token and opaque attempt ID to the application over HTTPS. Keep tokens out of logs, URLs, analytics and browser storage. Recover accessibly from cancellation or a rejected challenge.
5. Offer Apple Pay, Google Pay, Cash App Pay or ACH only after checking eligibility and each method's setup, verification and asynchronous status flow. A wallet return or successful tokenization cannot confirm payment.

## Server-side payment

Validate inputs with Zod. Enforce ownership, origin, rate limits and any required [Turnstile Siteverify](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) check on the server. Recompute custom amounts and limits using exact [minor units](https://developer.squareup.com/docs/build-basics/working-with-monetary-amounts). Reject stale or modified quotes.

Persist a unique operation key, reference, location and total before the first [CreatePayment](https://developer.squareup.com/reference/square/payments-api/create-payment) call. Lock the operation against concurrent submissions. This example uses a validated server record for one USD donation with no tip, automatic capture and a REST JSON response. Keep the key within 45 characters and the reference within 40.

```js
export function buildPayment(attempt, sourceId) {
  const { id, key, cents, locationId, currency } = attempt;
  const identifiers = [id, key, locationId, sourceId];
  if (!identifiers.every(value => typeof value === 'string' && value.trim()) ||
      id.length > 40 || key.length > 45 || currency !== 'USD' ||
      !Number.isSafeInteger(cents) || cents <= 0) {
    throw new Error('Invalid donation attempt');
  }
  return {
    idempotency_key: key,
    reference_id: id,
    source_id: sourceId,
    amount_money: { amount: cents, currency },
    location_id: locationId,
    autocomplete: true,
  };
}

export function matchesPayment(attempt, payment) {
  return typeof payment?.id === 'string' && payment.id.trim().length > 0 &&
    payment.status === 'COMPLETED' &&
    payment.reference_id === attempt.id &&
    payment.location_id === attempt.locationId &&
    payment.amount_money?.amount === attempt.cents &&
    payment.amount_money.currency === attempt.currency;
}
```

- Send the JSON body to `POST /v2/payments` with server-side bearer authorization, pinned version and JSON content type. Bound timeouts, check the HTTP status and validate the response schema. Return sanitized errors to the buyer.
- Retry only an unchanged request with the [same idempotency key](https://developer.squareup.com/docs/build-basics/common-api-patterns/idempotency). On timeout or ambiguity, keep the attempt unresolved and reconcile with Square. Never substitute a fresh token under the same key. Start a new attempt only after resolving the prior one and confirming the revised operation.
- Check the merchant context and any saved payment ID before applying `matchesPayment`. Compare the full expected transaction including refunds before fulfillment. Record the provider payment ID uniquely in the ledger. Treat [APPROVED and PENDING](https://developer.squareup.com/reference/square/objects/Payment) as unfinished, CANCELED and FAILED as unsuccessful and unknown states as unresolved.

## Webhook intake

For a single merchant, pass Hono's [c.req.raw](https://hono.dev/docs/api/request) before any body parser, the trusted subscription configuration, the installed Square SDK's [WebhooksHelper](https://developer.squareup.com/docs/webhooks/step3validate) and a durable inbox function. Verify runtime compatibility with the target Worker. Limit request size before buffering and reject missing configuration at startup.

```js
export async function acceptEvent(request, config, WebhooksHelper, persistOnce) {
  const signatureHeader = request.headers.get('x-square-hmacsha256-signature');
  if (!signatureHeader) return new Response(null, { status: 403 });
  const requestBody = await request.text();
  const verified = await WebhooksHelper.verifySignature({
    requestBody,
    signatureHeader,
    signatureKey: config.signatureKey,
    notificationUrl: config.notificationUrl,
  });
  if (!verified) return new Response(null, { status: 403 });

  let event;
  try {
    event = JSON.parse(requestBody);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (![event?.event_id, event?.merchant_id, event?.type].every(
    value => typeof value === 'string' && value.trim()
  )) return new Response(null, { status: 400 });
  if (event.merchant_id !== config.merchantId) return new Response(null, { status: 403 });

  try {
    await persistOnce(event);
  } catch {
    return new Response(null, { status: 503 });
  }
  return new Response(null, { status: 204 });
}
```

- Use the raw body once and the exact configured notification URL even behind a proxy. Fail closed on verifier errors. Never reconstruct the signed string from JSON or the incoming host.
- Atomically deduplicate by environment, merchant and `event_id` and record work durably before acknowledging. A duplicate already stored can succeed. Respond within [10 seconds](https://developer.squareup.com/docs/webhooks/overview). Square retries failed deliveries for up to 24 hours. Reconcile missed events independently.
- Validate each supported payload before use. Handle `payment.created` and [payment.updated](https://developer.squareup.com/reference/square/payments-api/webhooks) by reconciling current provider state. Handle [refund.created and refund.updated](https://developer.squareup.com/reference/square/refunds-api/webhooks) separately. Ignore unsupported types safely.
- Expect repeated or out-of-order notifications. Prevent stale state regressions. Use a unique fulfillment record per payment so API responses and different event IDs cannot trigger duplicate receipts or analytics.

## Recurring donations

1. Verify authorization and method eligibility. Configure a [catalog plan and plan variation](https://developer.squareup.com/docs/subscriptions-api/setup-plan). Check phase cadence, price, currency, start date and location. Persist the actual variation ID separately from the plan ID.
2. Resolve the customer and obtain explicit [card-on-file consent](https://developer.squareup.com/docs/cards-api/overview). Use the supported storage verification flow and [CreateCard](https://developer.squareup.com/reference/square/cards-api/create-card) to obtain a persistent card ID.
3. Use [CreateSubscription](https://developer.squareup.com/reference/square/subscriptions-api/create-subscription) with `plan_variation_id`, `location_id`, `customer_id` and the authorized `card_id` for automatic charging. Omitting the card can send an invoice. Use separate persisted operation keys for creation calls that support them.
4. Check [subscription.created and subscription.updated](https://developer.squareup.com/reference/square/subscriptions-api/webhooks). Activation alone cannot establish a paid renewal. Reconcile each invoice and payment before recording the gift.
5. Authenticate ownership before [CancelSubscription](https://developer.squareup.com/reference/square/subscriptions-api/cancel-subscription). Show the returned `canceled_date` at the end of the active billing period. Verify the later CANCELED status and distinguish cancellation from a refund.

## Refunds and related operations

- Verify refund authority, payment, prior refunds, eligible balance, currency and [current restrictions](https://developer.squareup.com/docs/payments-api/refund-payments). The standard Refunds API cannot refund payments older than one year. Check method-specific eligibility separately.
- Persist a distinct [refund key](https://developer.squareup.com/reference/square/refunds-api/refund-payment) per intended refund. Track the returned [refund status](https://developer.squareup.com/reference/square/objects/PaymentRefund). Notify completion only after reconciliation. Review failed, rejected and pending outcomes.
- Scope orders, inventory, disputes, loyalty and gift cards separately. Verify operations and permissions against the [REST reference](https://developer.squareup.com/docs/build-basics/general-considerations/using-rest-api). A payment request does not authorize unrelated changes.

## Donation experience and measurement

- Compose the form from shared `@theme.tools/ui` components. Offer labelled amount and frequency choices, optional tribute details, clear fees, a reachable submit button and [accessible errors](https://www.w3.org/TR/WCAG22/). Preserve non-sensitive input on retry. Avoid invented security badges and unverified social proof.
- Show pending while reconciling and success only for a verified completed payment. Offer a receipt without requiring marketing enrollment. Make celebratory motion optional and honor reduced motion.
- With applicable consent, emit a single `donation_complete` per confirmed payment. For [GA4 purchase](https://developers.google.com/analytics/devguides/collection/ga4/reference/events#purchase) reporting where appropriate, use an opaque transaction ID, currency, major-unit value and accurate items. Keep donor identity, tributes, tokens and raw provider payloads out of analytics and error reports.
- Test checkout changes with a defined eligible audience, denominator, time window and confirmed outcomes. Compare failure, abandonment and refund rates before adopting a change. Never promise a conversion lift.

## Transaction receipt

Send through [Amazon SES](https://docs.aws.amazon.com/ses/latest/dg/send-email.html) only after durable payment confirmation. Coordinate with provider receipts, verify the recipient and escape interpolated values. Include only verified links. Omit unsupported optional details.

```text
Subject: Payment received by {{organization}}

Thank you for your gift of {{amountWithCurrency}} on {{paymentDate}}.
Payment reference: {{publicReference}}
{{#if receiptUrl}}View your receipt: {{receiptUrl}}{{/if}}
{{#if managementUrl}}Manage future gifts: {{managementUrl}}{{/if}}
```

Keep charitable acknowledgments separate. For applicable US contributions, follow [IRS written acknowledgment requirements](https://www.irs.gov/charities-non-profits/charitable-organizations/charitable-contributions-written-acknowledgments), including organization, cash amount and whether goods or services were provided. Include the required description and good-faith estimate or applicable exception. Never assume deductibility or tax-exempt status.

## Verification and ownership

- Test offline with synthetic attempts and a fake inbox first. Under separate authorization, use [Sandbox payment fixtures](https://developer.squareup.com/docs/devtools/sandbox/payments) with the documented method-specific values. Exercise approval, decline, verification failure, timeout, duplicate submit, webhook retries, refunds and cancellation.
- Verify runtime SDK compatibility, actual CSP, merchant identity, durable deduplication, recovery and receipt suppression before live activation. Never use a customer charge as a test.
- This guide covers the requested Square payment lifecycle. The application owns its business rules and ledger, the messaging integration owns delivery and the analytics pipeline owns consent and reporting.
