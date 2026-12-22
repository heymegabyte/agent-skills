---
name: "payments"
priority: 2
pack: "payments"
triggers:
  - "stripe"
  - "stripe checkout"
  - "square"
  - "payment"
  - "billing"
  - "checkout"
  - "refund"
  - "dispute"
  - "chargeback"
  - "cancellation"
  - "charge.dispute"
  - "dispute.created"
  - "refund.updated"
  - "refund.failed"
  - "cancel_at_period_end"
paths:
  - "concern:stripe-billing"
  - "concern:square-payments"
last_reviewed: 2026-12-21
superseded_by: null
---

# Payments — Rail Routing + Refund/Dispute Automation

Choose a provider and design the refund, cancellation and dispute paths before accepting money. Defaults below guide implementation. They grant no authority to use a live account.

## New Stripe accounts for independent LLCs

1. For each new account, automatically select **United States (US)** without asking again. Honor an explicit country override for that account. Resolve conflicting evidence before submitting. Leave existing accounts unchanged. The default supplies no evidence of incorporation, address, residence or tax status.
2. Before creating anything, inspect the authorized Stripe organization and account switcher, including unfinished setup and sandbox entries. Match the intended LLC against the legal business name, domain, account ID and mode. A display name alone cannot establish ownership. Reuse a verified match. Reconcile ambiguous matches and pending attempts first.
3. For an authorized new LLC account, serialize setup per entity. Choose a **separate account** without sharing data across LLCs. Never copy another business's profile, customers, bank details or credentials. Use the confirmed name and domain for their corresponding fields and the country above. Submit at most one create after rechecking the target and confirming absence.
4. Refresh the switcher and reopen the account. Verify the account ID, organization, name, domain, country, mode and setup status where available. Record only nonsecret evidence and flag unverified fields. Distinguish account creation from live activation. After a timeout or ambiguous result, reconcile pending requests and delayed readbacks. An empty first read is inconclusive. Never assume failure and never retry until the earlier attempt is confirmed unsuccessful and no account exists.
5. Stop at missing legal or financial facts, identity checks, attestations, terms acceptance or new permissions. Do not infer tax IDs, ownership, addresses, representatives or banking details. This onboarding instruction excludes payments, payouts, paid Stripe Atlas formation and other purchases. Keep secrets and personal information out of reports.

## Payments Routing

**Stripe is the DEFAULT payment provider for ALL money flows** with Link enabled where supported. Use Square only for the channel the prompt explicitly requests. Record that request as `emdash.square_requested: true` in package.json.

### Authority and environments

- Use isolated fixtures for development. Access accounts or create sandbox data only within granted scope. Separate live and test credentials, signing secrets, object IDs and ledgers.
- Require explicit merchant authorization for the account, mode, operation and limits before changing live settings, migrating customers, moving funds, accepting disputes or submitting evidence. Obtain customer consent where applicable.
- A standing mandate may cover automated operations only within its stated scope. Record its reference and enforce limits at execution. Otherwise preserve the case and route it to an authorized decision-maker before the deadline.

### Core rule

- Accept money through [Stripe Checkout](https://docs.stripe.com/payments/checkout), Payment Element or Payment Links. Use [Billing](https://docs.stripe.com/billing/subscriptions/overview) for recurring SaaS.
- Use [Connect](https://docs.stripe.com/connect/accounts-v2/connected-account-configuration) for supported marketplace payouts. Prefer an Express dashboard where appropriate. Verify capabilities, liability, region and recipient onboarding before promising payouts.
- Prefer Stripe Terminal for in-person sales unless Square is requested. Confirm supported readers, Tap to Pay eligibility and device fees.
- For catalog and cart projects, use the [Medusa Stripe provider](https://docs.medusajs.com/resources/commerce-modules/payment/payment-provider/stripe) to keep payment state tied to orders. Qualify any requested Square adapter separately.

### Link and pricing

- Confirm [Stripe Link](https://docs.stripe.com/payments/link) in the receiving account’s payment method configuration. Test eligible and ineligible checkouts. Dynamic payment methods or a Payment Link alone do not demonstrate wallet availability.
- US list examples checked 2026-12-21. [Stripe](https://stripe.com/pricing) lists domestic online cards at 2.9% + 30¢ and Terminal domestic cards at 2.7% + 5¢. Verify actual terms, currency, add-ons and plan before quoting.
- [Link pricing](https://stripe.com/payments/link) lists Instant Bank Payments at 2.6% + 30¢ per successful transaction.
- The separate [stablecoin promotion](https://stripe.com/payments/link) is 0.8% through January 1, 2027. Recheck before quoting.
- Offer [eligible US bank payments](https://docs.stripe.com/payments/link/instant-bank-payments) for larger gifts and purchases. Instant confirmation does not promise settlement, payout timing or immunity from disputes.
- For agent purchases use [scoped shared payment tokens](https://docs.stripe.com/agentic-commerce/concepts/shared-payment-tokens) only with explicit buyer consent. Respect recipient, amount, currency and expiration limits. Reauthorize changed terms.
- Reconcile by provider, account, environment and payment IDs. Never infer a match from a statement descriptor or customer email alone.

### Square, mixed scenarios and migration

- [Square Free](https://squareup.com/us/en/pricing) US list examples are 3.3% + 30¢ online and 2.6% + 15¢ for tap, dip or swipe. [Online Payment APIs](https://developer.squareup.com/us/en/online-payment-apis) list 2.9% + 30¢. Verify the channel and agreement.
- Fail review for Square SDK or checkout usage without the request marker. Check imports and server routes as well as dependencies. A Square POS request leaves web checkout on Stripe unless separately requested.
- Route SaaS and donation events by verified product and account. Keep payment operations distinct even if several flows share a webhook endpoint.
- Before migration, inventory outstanding payments, disputes, mandates and subscriptions. Plan a reversible cutover, verify identity mappings and obtain any required new authorizations. Never duplicate billing.
- Keep the legacy handler available for outstanding refunds, disputes and delayed events. Reconcile both ledgers before closing any endpoint.

### Donation tier UX

- Follow the [donation guide](../06-build-and-slice-loop/stripe-first-donations.md). Offer $10/$25/$50/$100/$250/$1000 and custom USD amounts. Validate server-side and disclose the recipient, cadence and final total before confirmation.
- Require affirmative monthly consent. Offer optional tributes and donor-wall anonymity. Verify impact claims and employer matching, donor-advised fund or PayPal Giving Fund eligibility before offering those paths.
- Confirm the organization’s actual [tax obligations](https://docs.stripe.com/tax/registering) per jurisdiction and transaction. Nonprofit status alone cannot resolve sales tax, deductibility or pricing.
- Distinguish a payment confirmation from a [charitable acknowledgment](https://www.irs.gov/charities-non-profits/charitable-organizations/charitable-contributions-written-acknowledgments). Verify the issuer, amount and any goods or services provided before making tax statements.

## Webhook architecture

- Preserve the raw request body. Use the endpoint’s signing secret and provider SDK verification before parsing, writing or dispatching. Validate the signed event with Zod and check account, environment and object ownership.
- At `/webhooks/stripe`, verify [Stripe-Signature](https://docs.stripe.com/webhooks) with timestamp tolerance enabled. Handle duplicate and out-of-order deliveries. Retrieve current objects in the correct connected account.
- At `/webhooks/square`, verify [x-square-hmacsha256-signature](https://developer.squareup.com/docs/webhooks/step3validate) using the subscription signature key, exact registered notification URL and raw body. Do not reconstruct the URL from request headers.
- Persist verified events with durable work before returning 2xx. Acknowledge stored duplicates safely. Return a retryable error if persistence fails. Recover pending work with bounded retries and alert on stalled cases.
- Derive an operation key from the intended effect, target and stable business request ID. Separate legitimate partial refunds. Persist a request fingerprint and reject different parameters under the same key.
- For [Stripe v1 POST retries](https://docs.stripe.com/api/idempotent_requests), reuse the same `Idempotency-Key` and parameters. Keys can expire after 24 hours. For [Square](https://developer.squareup.com/docs/build-basics/common-api-patterns/idempotency), follow each endpoint’s `idempotency_key` support.
- On timeout or uncertain completion, reconcile provider state and external IDs before another attempt. A database uniqueness constraint cannot establish whether a remote call succeeded.

## Refund + Dispute Automation

### Decision rules

- Automate intake, validation, deadline tracking and reconciliation on every rail. Keep irreversible actions within the recorded mandate. Escalate exceptions, unsupported currencies and missing facts without silent approval.
- Treat [Radar](https://docs.stripe.com/radar/transaction-risk-prevention) `risk_score > 75` as a local review signal when available. Check actual payment status. Cancel an eligible uncaptured authorization or refund an eligible captured charge only under approved policy.
- For eligible USD disputes, keep the local acceptance ceiling of $25 (2500 cents) under an explicit mandate. Check open status, response deadline and prior outcomes first. Never refund a disputed payment in parallel.
- Prepare verified evidence for larger disputes and exceptions. Minimize personal data and require authority for final submission. Track provider decisions and reconcile balance changes.

### Stripe disputes and refunds

- Route `charge.dispute.created` to the [response workflow](https://docs.stripe.com/disputes/responding). Accept an eligible dispute with [stripe.disputes.close](https://docs.stripe.com/api/disputes/close). Closing concedes the dispute and is irreversible.
- For a challenge, [stage evidence](https://docs.stripe.com/api/disputes/update) with `submit: false`. Supply an uploaded file ID for the receipt. Review the full package before submitting.
- Validate original charge, refundable remainder, currency and prior credits. Follow [refund status](https://docs.stripe.com/refunds) through `refund.created`, `refund.updated` and `refund.failed`. Use `charge.refunded` for reconciliation, including partial refunds.

### Stripe subscription cancellation

- Under the local cancellation policy, use immediate cancellation and a prorated refund for eligible unused time within 30 days of the applicable paid period start. Otherwise set `cancel_at_period_end: true`. Honor contract terms and applicable law.
- Verify the paid invoice, currency and service period for each affected item. From [2025-03-31.basil](https://docs.stripe.com/changelog/basil/2025-03-31/deprecate-subscription-current-period-start-and-end) read `current_period_start` and `current_period_end` on subscription items.
- Preview [prorations](https://docs.stripe.com/billing/subscriptions/prorations) and resolve unpaid invoices or mixed periods before acting. [Cancellation](https://docs.stripe.com/billing/subscriptions/cancel) and a cash refund are separate operations. Avoid granting both a credit and a refund for the same unused time.

### Square disputes and refunds

- Route [dispute.created](https://developer.squareup.com/reference/square/disputes-api/webhooks/dispute.created) to the same scoped decision process. Check the seller, disputed payment and deadline. Use [AcceptDispute](https://developer.squareup.com/reference/square/disputes-api/accept-dispute) only for authorized concessions.
- Upload evidence before [SubmitEvidence](https://developer.squareup.com/reference/square/disputes-api/submit-evidence). Reconcile the dispute state before retries. Track individual refunds using [refund.updated](https://developer.squareup.com/reference/square/refunds-api/webhooks/refund.updated).

### Refund receipts

- After confirmed success, enqueue one Amazon SES receipt per refund. Target dispatch within 30 seconds. Retry durably with deduplication and alert on failure. [ctx.waitUntil()](https://developers.cloudflare.com/workers/runtime-apis/context/) alone cannot guarantee delivery.
- Use a verified sender under [email deliverability](email-deliverability.md). Convert [minor units](https://docs.stripe.com/currencies) for the currency before formatting with `Intl.NumberFormat`. Do not log personal details or payment credentials.

### D1 schema

Illustrative fresh schema. Migrate existing data separately after verifying account and mode. [Batch](https://developers.cloudflare.com/d1/worker-api/d1-database/) related writes atomically. Use the pending rows as durable work, claim conditionally and persist reconciliation details before marking success.

```sql
CREATE TABLE payment_events (
  source TEXT NOT NULL CHECK (source IN ('stripe', 'square')),
  account_id TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('test', 'live')),
  event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  received_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  processed_at TEXT,
  PRIMARY KEY (source, account_id, mode, event_id)
);

CREATE TABLE payment_operations (
  source TEXT NOT NULL CHECK (source IN ('stripe', 'square')),
  account_id TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('test', 'live')),
  operation_key TEXT NOT NULL,
  request_fingerprint TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'pending'
    CHECK (state IN ('pending', 'claimed', 'uncertain', 'succeeded', 'failed')),
  provider_id TEXT,
  PRIMARY KEY (source, account_id, mode, operation_key)
);
```

### Release checklist

- Test altered signatures, duplicate and reordered events, concurrent claims, interrupted writes, uncertain provider responses, missing authority and failed refunds in isolation.
- Verify account and mode isolation, billing-period boundaries, dispute deadlines, consent and confirmation delivery. Check current API versions before enabling any authorized automation.
- Run the [refund examples](https://github.com/heymegabyte/agent-skills/blob/main/reference/refund-automation.md) against the checkout schema. Verify provider adapters and concurrent balance reservations separately before enabling automation.
