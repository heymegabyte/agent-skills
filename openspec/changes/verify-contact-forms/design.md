# Confirm contact receipt

Keep the acknowledgement tied to one persisted message. Treat email as a separately monitored notification. Only the database and JavaScript examples run in the offline fixture. The Hono integration and eight browser checks belong to the consuming app.

## Section research

### 06-build-and-slice-loop/contact-forms-and-endpoints.md

- Lines 1–16. Connect labelled controls to their errors and keep a fallback route available. [Forms](https://react.dev/reference/react-dom/components/form), [labels](https://www.w3.org/WAI/tutorials/forms/labels/), [notifications](https://www.w3.org/WAI/tutorials/forms/notifications/), [widget](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/).
- Lines 17–31. Keep a typed inbox with a unique receipt and explicit notification states. [SQLite strict tables](https://www.sqlite.org/stricttables.html), [D1](https://developers.cloudflare.com/d1/worker-api/prepared-statements/).
- Lines 32–41. Return a receipt only on insert or matching replay. [UPSERT](https://sqlite.org/lang_upsert.html), [RETURNING](https://www.sqlite.org/lang_returning.html).
- Lines 42–58. Bind successful verification to the configured site and action with a bounded request. [Siteverify](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/), [timeout](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static).
- Lines 59–78. Bound the JSON body and reject malformed fields. [Hono](https://hono.dev/docs/middleware/builtin/body-limit), [Zod](https://zod.dev/api).
- Lines 79–93. Apply location-specific throttling before verification and bind validated values. [Rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/), [prepared statements](https://developers.cloudflare.com/d1/worker-api/prepared-statements/).
- Lines 94–97. Claim work once and monitor delivery separately. [RETURNING](https://www.sqlite.org/lang_returning.html), [SendEmail](https://docs.aws.amazon.com/ses/latest/APIReference-V2/API_SendEmail.html), [SES mail lifecycle](https://docs.aws.amazon.com/ses/latest/dg/send-email-concepts-process.html).
- Lines 98–120. Keep the key stable through transport errors. [Forms](https://react.dev/reference/react-dom/components/form), [fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch), [timeout](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static).
- Lines 121–138. Check receipt before clearing the draft and refresh consumed challenges. [Notifications](https://www.w3.org/WAI/tutorials/forms/notifications/), [widget reset](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/).
- Lines 139–151. Test observable state transitions with controlled responses. [Test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/), [network](https://playwright.dev/docs/network), [assertions](https://playwright.dev/docs/test-assertions).
- Lines 152–156. Separate list consent, payment fulfilment and scoped feedback. [Listmonk](https://listmonk.app/docs/apis/lists/), [Stripe](https://docs.stripe.com/checkout/fulfillment), [Zod](https://zod.dev/api), [D1](https://developers.cloudflare.com/d1/worker-api/prepared-statements/).

### tests/contact-forms.test.mjs

- Lines 1–11. Extract the shipped examples from disk. [Node files](https://nodejs.org/api/fs.html), [runner](https://nodejs.org/api/test.html).
- Lines 12–30. Exercise real conditional conflict handling in memory. [SQLite](https://nodejs.org/api/sqlite.html), [UPSERT](https://sqlite.org/lang_upsert.html).
- Lines 31–51. Stub the verification transport and reject wrong context and HTTP failure. [Siteverify](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/), [assertions](https://nodejs.org/api/assert.html).
- Lines 52–79. Reproduce ambiguous responses, concurrent submissions and fresh drafts. [Fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch), [runner](https://nodejs.org/api/test.html).
