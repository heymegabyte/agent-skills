# Donation contract verification

## Scope

Reviewed every section of `06-build-and-slice-loop/stripe-first-donations.md`, the component summary, both conflicting form contracts, donor page composition and campaign handoff in `15-site-generation/template-system.md`, and the matching donation release gate in `15-site-generation/build-breaking-rules.md`. Checked `rules/payments.md`, `rules/website-build-manifest.md` and `15-site-generation/quality-gates.md`. Tracked non-Markdown files contained no executable validator or route binding for the three prior donation endpoints. Separate consuming applications were outside scope.

## Sources by section

| Topic | Evidence and resulting change |
| --- | --- |
| Primary account, component contract and template integration | [Hosted Checkout](https://docs.stripe.com/payments/checkout), [Payment Element](https://docs.stripe.com/payments/payment-element), [Stripe Link checkout](https://docs.stripe.com/payments/link/checkout-link), [Connect direct charges](https://docs.stripe.com/connect/direct-charges), [Connect subscriptions](https://docs.stripe.com/connect/subscriptions). Select one hosted Session and one receiving account per attempt. |
| Presets, custom amounts, cadence and optional extra | [Currency limits](https://docs.stripe.com/currencies), [Checkout subscriptions](https://docs.stripe.com/payments/checkout/build-subscriptions), [pricing](https://stripe.com/pricing), [payment consent](https://docs.stripe.com/payments/save-and-reuse), [portal](https://docs.stripe.com/customer-management). USD choices come from local policy. Monthly display and explicit consent are separate. No processor rate or customer benefit is presumed. |
| Endpoint and component data | [Create Session](https://docs.stripe.com/api/checkout/sessions/create), [metadata](https://docs.stripe.com/metadata), [idempotency](https://docs.stripe.com/api/idempotent_requests), [expire Session](https://docs.stripe.com/api/checkout/sessions/expire). Use server-side approved minor units and separate payment and subscription branches. |
| Connect onboarding | [Account Links](https://docs.stripe.com/api/account_links/create), [Account status](https://docs.stripe.com/api/accounts/object), [Connect events](https://docs.stripe.com/connect/webhooks). Verify capabilities before accepting donations. |
| Receipt and campaign evidence | [Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment), [subscription events](https://docs.stripe.com/billing/subscriptions/webhooks), [webhooks](https://docs.stripe.com/webhooks), [Stripe receipts](https://docs.stripe.com/receipts), [Amazon SES](https://docs.aws.amazon.com/ses/latest/dg/send-email-api.html). One paid gift per one-time Session or paid subscription invoice. |
| FAQ, tax statements and impact | [US charitable acknowledgements](https://www.irs.gov/charities-non-profits/charitable-organizations/charitable-contributions-written-acknowledgments), [FAQ eligibility](https://developers.google.com/search/docs/appearance/structured-data/faqpage). Remove invented impact defaults, including allocations previously totaling 101 percent. Require organization-specific sources. |
| Secondary giving, historical examples and cross-references | Local payment routing and prior site briefs establish the secondary placement policy. Neither site nor any external alternative was certified as currently operating. Historical incidents remain migration examples. |
| Validator and build gate | [Stripe testing](https://docs.stripe.com/testing), [Billing simulations](https://docs.stripe.com/billing/testing/test-clocks). Verify rendered user behavior and provider outcomes in consuming projects. The named validator is an acceptance target here. |

## Offline results

- Parsed YAML in all three documents, checked relative link targets, and verified the same primary endpoint and absence of the old hardcoded processing estimates and account props in scope.
- Compiled both TypeScript examples in strict mode against `PostCheckoutSessionsBody` from the local Stripe type snapshot. Exercised the six configured USD presets, monthly cadence and optional extra. All 13 rejection cases passed, including invalid numbers, below/above bounds, over-limit totals, missing consent, unavailable monthly service, absent extra and currency mismatch.
- Strict OpenSpec validation and scoped whitespace checks passed. No payment, Stripe account, deployment, receipt, donor data, browser or provider sandbox was used. This change updates implementation guidance and release criteria only.
