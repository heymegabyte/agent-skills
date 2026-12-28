---
name: "Stripe-First Donations"
version: "2.0.1"
updated: "2026-12-22"
description: "Build a Stripe-hosted donation checkout with Link, validated amounts, explicit monthly consent, optional additional gifts, account-scoped reconciliation and verified donor acknowledgements."
---

# Stripe-First Donations

## Choose the receiving account

- Follow [payment policy](../rules/payments.md). The primary donation action opens [Stripe-hosted Checkout](https://docs.stripe.com/payments/checkout). Enable [Stripe Link checkout](https://docs.stripe.com/payments/link/checkout-link) in the receiving account’s payment method settings and test eligibility for both modes.
- For an organization collecting directly, use its own account. For a multi-tenant platform collecting on behalf of an onboarded organization, use [Connect direct charges](https://docs.stripe.com/connect/direct-charges) when supported by its account configuration.
- Resolve the organization, campaign, product, currency, environment and Stripe account from verified server configuration. In Connect mode create and retrieve objects in the same connected account. Keep product and customer IDs scoped to that account.
- Confirm supported methods, currencies, recurring capability, fees and payout schedule for each organization. Offer eligible Link bank payments where available. Never promise a particular wallet, nonprofit discount, conversion rate, settlement time or tax outcome.

## Component contract

Use the [DonationForm template](../15-site-generation/template-system.md#donationformtsx) with shared React 19 controls from `@theme.tools/ui`. The site owns content and routing. Reusable money handling belongs in the shared billing implementation. The following is an integration contract, not an exported component API.

- Render `<form data-donation>` with labelled monthly and one-time choices, presets, a custom amount, currency, tribute options, optional donor-wall anonymity and one primary action.
- Obtain a server quote before redirect. Show recipient, campaign, gift, optional extra, total, currency, cadence and cancellation terms. Announce changes. Preserve input when validation, network calls or Checkout fail.
- Support “In honor of” and “In memory of” without automatically publishing personal information. Keep tribute text, email and names out of analytics, URLs and Stripe metadata. Store private fields behind the donation reference.
- Disable repeat submissions during session creation. Only follow the hosted URL returned by the server. This flow needs no browser-side Payment Element, separate PaymentIntent or second subscription. A dedicated [Elements](https://docs.stripe.com/payments/payment-element) integration requires its own reviewed contract.

## Presets and custom amounts

- The local USD preset policy is $10, $25, $50, $100, $250 and $1,000 plus Custom. Store these as `[1000, 2500, 5000, 10000, 25000, 100000]` in USD minor units. Treat them as choices, not evidence of donor impact.
- Offer only approved values within configured bounds for the receiving account, currency, campaign and cadence. Configure other currencies separately. Omit unsupported presets and clear an invalid selection rather than silently changing it.
- Parse the donor’s localized decimal input using the supported currency precision. Reject excess decimal places, ambiguous separators, nonpositive values, invalid numbers and overflow. Never multiply an unvalidated floating-point input by 100.
- Validate the gift and final total against organization policy and [Stripe amount limits](https://docs.stripe.com/currencies). Use integer minor units through storage and Checkout. Format display values with the correct currency and locale.
- Authorize a custom amount on the server before constructing the line item. For monthly gifts apply that fixed agreed amount every month. A donor choosing a new amount starts a fresh quote.

## Frequency and consent

- The project’s quality gate initially highlights Monthly where recurring donations are available. Keep One-time equally accessible. If monthly billing is unavailable, disable it with an explanation and record the capability exception.
- A highlighted choice never authorizes recurring payment. Require a separate unchecked acknowledgement of the exact monthly total, first charge, renewal schedule and cancellation method. Show the same cadence in Checkout.
- Use explicit actions such as “Continue to donate $50 monthly” and “Continue to donate $50 once” for a validated USD quote. Reset recurring consent on edits to amount, currency, campaign, recipient, extra contribution or cadence.
- Record the accepted quote, terms version and time. Provide a tested subscription management path, such as the [Stripe customer portal](https://docs.stripe.com/customer-management), with access verified for the correct donor and account.

## Optional extra contribution

- Offer an unchecked additional gift only when the organization has configured it. Show the exact increment and total. If it recurs, disclose that it is included every month before requesting consent.
- For example, an organization offering an optional $2 contribution on a $50 USD monthly gift displays $52 per month when selected and $50 per month when cleared. This illustrates an extra donation, not a fee estimate.
- Keep provider processing costs, optional donor gifts and platform revenue distinct. Never compute `application_fee_amount` from a guessed processor rate. This contract collects no platform fee. Reconcile actual costs with Stripe records and [account-specific pricing](https://stripe.com/pricing).
- Do not claim the organization receives the gross charge or that an extra contribution covers every cost. Omit unverifiable impact and tax claims.

## Backend endpoint

1. In Hono, validate a strict Zod 4 body containing `campaignId`, `currency`, `amountMinor`, `recurrence`, `addExtra` and approved tribute/privacy options. Use [z.boolean()](https://zod.dev/api#booleans) for JSON choices including the later monthly acknowledgement. Never coerce a string such as `"false"` to consent. Resolve the tenant independently. Reject mismatched campaigns and unavailable configurations before calling Stripe.
2. Issue an expiring quote bound to this donor session and the server’s policy version. On `POST /api/donate/checkout` validate the quote ID, attempt ID and recurring acknowledgement. Reload the quote and recompute its total. Return a revised quote for renewed approval when terms change.
3. Build [Checkout Session parameters](https://docs.stripe.com/api/checkout/sessions/create) from the accepted quote. Use a configured product in the receiving account. Keep automatic currency conversion off for this fixed-currency example. Adapt the fields to the project’s pinned Stripe API and SDK versions.

```ts
interface GiftPolicy {
  currency: string;
  minMinor: number;
  maxMinor: number;
  extraMinor?: number;
  monthlyEnabled: boolean;
  productId: string;
  successUrl: string;
  cancelUrl: string;
}

interface AcceptedGift {
  reference: string;
  currency: string;
  amountMinor: number;
  recurrence: 'one-time' | 'monthly';
  addExtra: boolean;
  monthlyConsent: boolean;
}

function checkoutParams(gift: AcceptedGift, policy: GiftPolicy) {
  if (gift.recurrence !== 'one-time' && gift.recurrence !== 'monthly') {
    throw new Error('Unsupported cadence');
  }
  if (typeof gift.addExtra !== 'boolean' || typeof gift.monthlyConsent !== 'boolean') {
    throw new TypeError('Expected boolean donation choices');
  }
  const monthly = gift.recurrence === 'monthly';
  if (gift.currency !== policy.currency) throw new Error('Unsupported currency');
  if (monthly && (policy.monthlyEnabled !== true || gift.monthlyConsent !== true)) {
    throw new Error('Monthly unavailable or consent missing');
  }
  const extra = gift.addExtra ? policy.extraMinor : 0;
  if (extra === undefined || (gift.addExtra && extra <= 0)) {
    throw new Error('Extra contribution unavailable');
  }
  const total = gift.amountMinor + extra;
  const amounts = [gift.amountMinor, extra, total, policy.minMinor, policy.maxMinor];
  if (!amounts.every(Number.isSafeInteger) || policy.minMinor < 1 ||
      gift.amountMinor < policy.minMinor || total > policy.maxMinor) {
    throw new RangeError('Unsupported amount');
  }
  const metadata = { donation_ref: gift.reference };
  return {
    mode: monthly ? 'subscription' as const : 'payment' as const,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: policy.currency,
        product: policy.productId,
        unit_amount: total,
        ...(monthly ? { recurring: { interval: 'month' as const } } : {}),
      },
    }],
    metadata,
    ...(monthly ? { subscription_data: { metadata } } : { payment_intent_data: { metadata } }),
    adaptive_pricing: { enabled: false },
    success_url: policy.successUrl,
    cancel_url: policy.cancelUrl,
  };
}
```

4. Persist an attempt keyed to account, environment, donation and quote. Pass its stable [idempotency key](https://docs.stripe.com/api/idempotent_requests) to `stripe.checkout.sessions.create`. Set the SDK’s `stripeAccount` option only for Connect direct charges. Keep hosted Checkout as the default UI. Use server-owned HTTPS return URLs.
5. Save the Session ID before returning the hosted URL. Retry the same attempt with identical parameters. Reconcile uncertain results before creating a replacement. [Expire](https://docs.stripe.com/api/checkout/sessions/expire) superseded open sessions and prevent a second live attempt after payment.
6. If a deployed tenant uses `/api/sites/<id>/donate-checkout`, route it through the same validated handler. Check the path ID against tenant context. Retire old intent-only clients as a coordinated migration because their response shape differs.

## Connect onboarding

1. For Connect only, authorize the organization owner in the admin dashboard and resolve the correct connected account. Select the appropriate [hosted onboarding](https://docs.stripe.com/connect/hosted-onboarding) flow for that account’s configuration and API version.
2. For supported Accounts v1 integrations, create a short-lived [Account Link](https://docs.stripe.com/api/account_links/create) with trusted return and refresh URLs. Regenerate expired links after rechecking authorization.
3. On return, retrieve the [account](https://docs.stripe.com/api/accounts/object). Check required payment capabilities, charge and payout readiness and outstanding restrictions. Reconcile connected account changes through [Connect events](https://docs.stripe.com/connect/webhooks).
4. Keep checkout unavailable until verified. If capabilities change, suspend affected operations and show an honest status with optional alerts. A successful onboarding redirect alone cannot activate donations.

## Payment evidence and receipts

- Verify the raw request and signature at `/webhooks/stripe` using the appropriate endpoint configuration. Check live/test mode, expected account, currency, amount, campaign and internal reference. Quarantine mismatches. Handle [duplicate and unordered events](https://docs.stripe.com/webhooks).
- **One-time gifts** use [Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment). For `checkout.session.completed` or `checkout.session.async_payment_succeeded` retrieve the Session and require `mode=payment` and `payment_status=paid`. Keep unpaid delayed methods pending and handle asynchronous failures.
- **Monthly gifts** use [Billing webhooks](https://docs.stripe.com/billing/subscriptions/webhooks). Link the Checkout Session to its subscription, then reconcile each `invoice.paid` to the expected subscription and positive payment. Check actual payment evidence before counting an invoice marked paid out of band. Never count the subscription Session as a second gift.
- Deduplicate events by environment, account and event ID. Enforce one gift and one acknowledgement per paid one-time Session or subscription invoice. Persist the ledger entry and acknowledgement job together. Reconcile late events, failures, refunds, disputes and cancellations.
- Show pending status until the ledger confirms the payment. A return URL, analytics click or saved Session cannot establish a paid gift. Verify access before displaying donor details.
- Dispatch the organization’s acknowledgement through [Amazon SES](https://docs.aws.amazon.com/ses/latest/dg/send-email-api.html) with a verified sender. Target dispatch within 30 seconds of verified payment. Coordinate with [Stripe receipts](https://docs.stripe.com/receipts) to avoid duplicate messages.
- Include organization, date, amount, currency, reference and monthly management instructions when applicable. Use only verified legal status and approved jurisdiction-specific language. For US acknowledgements review [IRS requirements](https://www.irs.gov/charities-non-profits/charitable-organizations/charitable-contributions-written-acknowledgments), including goods or services received.

## Secondary giving options

- Place approved external giving links below Stripe in “Other ways to give.” Preserve supported check, donor-advised fund, employer match, volunteer match, planned giving and in-kind routes.
- Display only verified destinations and program terms. Keep secondary providers out of the primary flow and label departures from the organization’s site. Never silently switch processors after a decline.

## Validator and release checks

The [quality gate](../15-site-generation/quality-gates.md) names `validate-donation-stripe-first.mjs`. This repository does not ship that executable. Check the consuming project for its implementation and capture equivalent tests if absent.

- Validate actual rendered controls, keyboard operation, currency-specific amounts, cadence changes, explicit consent, optional extra totals, recipient identity and correct endpoint. Static Stripe script detection cannot prove hosted Checkout works.
- Exercise both modes in a [Stripe sandbox](https://docs.stripe.com/testing). Check cancellation, retries, delayed payment, duplicate and out-of-order events, cross-account rejection, refunds and disabled onboarding. Use [Billing simulations](https://docs.stripe.com/billing/testing/test-clocks) where supported to verify renewals.
- Record sanitized evidence for account scope, Session mode, line item, paid event, ledger, acknowledgement and cancellation. Exclude payment details, donor identity, hosted URLs and credentials. Never run a live donation as a test.
- After a timeout, confirm account, mode and original attempt before replay. Test a delayed success reaching the ledger after the donor has closed the return page.

## Historical migration examples

- The May 2026 njsk.org brief called for replacing a PayPal-first experience. Keep the primary form unavailable until the designated recipient is verified.
- The May 2026 lonemountainglobal.com brief moved a Donorbox-first experience to a secondary link. Reconfirm the organization’s current destination before reuse.
- These historical briefs establish migration requirements only. Reverify live behavior independently before reporting deployment status.

## Related guidance

- [Payment routing and donation tiers](../rules/payments.md)
- [Template and donor-facing evidence](../15-site-generation/template-system.md#donationformtsx)
- [Site release checks](../15-site-generation/build-breaking-rules.md)
