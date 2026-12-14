# Verify actual fulfillment

The former duplicate check passed with no successful writes and the email test assumed an unrelated provider.

## Section research

### 07-quality-and-verification/testing-matrices.md

- Lines 1–22. Verify the order and subscription outcomes independently of the redirect. [stripe](https://docs.stripe.com/testing), [sandbox](https://docs.stripe.com/sandboxes), [bill](https://docs.stripe.com/billing/subscriptions/webhooks), [fulfill](https://docs.stripe.com/checkout/fulfillment), [refunds](https://docs.stripe.com/refunds).
- Lines 23–42. Require two accepted deliveries with one logical result and no prior effects. [events](https://docs.stripe.com/webhooks), [fulfill](https://docs.stripe.com/checkout/fulfillment).
- Lines 43–58. Exercise six viewports and wait for image decoding. [emulate](https://playwright.dev/docs/emulation), [image](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode), [content](https://playwright.dev/docs/locators).
- Lines 59–65. Separate provider acceptance, delivery, inbox review and bulk preferences. [ses](https://docs.aws.amazon.com/ses/latest/dg/send-an-email-from-console.html), [delivery](https://docs.aws.amazon.com/ses/latest/dg/monitor-using-event-publishing.html), [mail](https://listmonk.app/docs/configuration/).
- Lines 66–78. Use deterministic provider failures and accessible form feedback. [forms](https://www.w3.org/WAI/tutorials/forms/notifications/), [route](https://playwright.dev/docs/network).
- Lines 79–85. Compare visible content, image purpose and layout after readiness. [emulate](https://playwright.dev/docs/emulation), [images](https://www.w3.org/WAI/tutorials/images/), [content](https://playwright.dev/docs/locators).

### tests/test-matrix.test.mjs

- Lines 1–32. Reject zero-effect and double-effect runs and verify six dimensions. [node](https://nodejs.org/api/test.html), [events](https://docs.stripe.com/webhooks), [emulate](https://playwright.dev/docs/emulation).

### tests/test-matrix.runtime.mjs

- Lines 1–27. Check the decoded fixture at each size with broken and absent image controls. [image](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode), [emulate](https://playwright.dev/docs/emulation).

## External boundary

The event adapter is local. No Stripe transactions, email deliveries or production submissions occurred.
