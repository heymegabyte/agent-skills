# Server-owned billing decisions

Preserve the existing guide path. Use the local payment and email policies for fleet defaults and Stripe documentation for provider behavior. Check TypeScript fragments in isolation without credentials, charges or SDK network calls.

## Section research

- Routing — [connect](https://docs.stripe.com/connect), [terminal](https://docs.stripe.com/terminal), [Stripe Link](https://docs.stripe.com/payments/link)
- Seats, proration and taxes — [quantities](https://docs.stripe.com/billing/subscriptions/quantities), [prorations](https://docs.stripe.com/billing/subscriptions/prorations), [update](https://docs.stripe.com/api/subscriptions/update), [subscriptions](https://docs.stripe.com/tax/subscriptions), [registering](https://docs.stripe.com/tax/registering)
- Donations — [pay-what-you-want](https://docs.stripe.com/payments/checkout/pay-what-you-want), [create](https://docs.stripe.com/api/checkout/sessions/create)
- Catalog setup — [how-products-and-prices-work](https://docs.stripe.com/products-prices/how-products-and-prices-work), [idempotent_requests](https://docs.stripe.com/api/idempotent_requests)
- Hosted Checkout — [create](https://docs.stripe.com/api/checkout/sessions/create), [dynamic-payment-methods](https://docs.stripe.com/payments/payment-methods/dynamic-payment-methods), [Stripe Link](https://docs.stripe.com/payments/link)
- Appearance — [appearance](https://docs.stripe.com/payments/checkout/customization/appearance)
- Webhook delivery and fulfillment — [webhooks](https://docs.stripe.com/webhooks), [signature](https://docs.stripe.com/webhooks/signature), [Stripe SDK](https://raw.githubusercontent.com/stripe/stripe-node/master/src/Webhooks.ts), [webhooks](https://docs.stripe.com/billing/subscriptions/webhooks), [fulfillment](https://docs.stripe.com/checkout/fulfillment.md?ui=full-page)
- Cancellation, credit, refunds and disputes — [cancel](https://docs.stripe.com/billing/subscriptions/cancel), [balance](https://docs.stripe.com/billing/customer/balance), [refunds](https://docs.stripe.com/refunds), [disputes](https://docs.stripe.com/disputes)
- Donation progress and follow-up — [pay-what-you-want](https://docs.stripe.com/payments/checkout/pay-what-you-want), [fulfillment](https://docs.stripe.com/checkout/fulfillment.md?ui=full-page)
- Conversion, pricing psychology and ethics — [customer-portal](https://docs.stripe.com/billing/subscriptions/customer-portal), [saas-pricing-models-101](https://stripe.com/resources/more/saas-pricing-models-101)
- Meter events — [recording-usage-api](https://docs.stripe.com/billing/subscriptions/usage-based/recording-usage-api), [create](https://docs.stripe.com/api/billing/meter/create), [create](https://docs.stripe.com/api/billing/meter-event/create)
- Entitlements — [entitlements](https://docs.stripe.com/billing/entitlements.md?dashboard-or-api=api), [object](https://docs.stripe.com/api/entitlements/active-entitlement/object), [list](https://docs.stripe.com/api/entitlements/active-entitlement/list)
- Agent purchases — [agentic-commerce](https://docs.stripe.com/agentic-commerce), [protocol](https://docs.stripe.com/agentic-commerce/protocol)
- Metronome — [usage-based](https://docs.stripe.com/billing/subscriptions/usage-based), [compare-metronome](https://docs.stripe.com/billing/subscriptions/usage-based/compare-metronome)
- Keys and testing — [keys](https://docs.stripe.com/keys), [testing](https://docs.stripe.com/billing/testing)
- SaaS models, metrics and pricing — [analytics](https://docs.stripe.com/billing/subscriptions/analytics), [saas-pricing-models-101](https://stripe.com/resources/more/saas-pricing-models-101)
