# Preserve error responses

The former guide promised successful reporting, returned HTML to API clients and rejected its own page title. Use a prepared site document to keep recovery links available when the application fails. Reserve fallback navigation for a rejected fetch.

## Section research

### 06-build-and-slice-loop/custom-error-pages.md

- Lines 1–13. Confirm direct missing-route responses through the asset layer. [http](https://www.rfc-editor.org/rfc/rfc9110.html), [soft](https://developers.google.com/search/docs/crawling-indexing/http-network-errors), [spa](https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/), [assets](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/).
- Lines 14–17. Provide meaningful recovery actions and honest retry estimates. [missing](https://design-system.service.gov.uk/patterns/page-not-found-pages/), [error](https://design-system.service.gov.uk/patterns/problem-with-the-service-pages/), [outage](https://design-system.service.gov.uk/patterns/service-unavailable-pages/), [retry](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After).
- Lines 18–25. Use a self-contained branded document, distinct page title, keyboard focus and a separate client boundary. [static](https://react.dev/reference/react-dom/server/renderToStaticMarkup), [title](https://www.w3.org/WAI/WCAG22/Understanding/page-titled.html), [focus](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html), [react](https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary).
- Lines 26–36. Install the handlers before routing and check brand inputs. [app](https://hono.dev/docs/api/hono), [middleware](https://hono.dev/docs/guides/middleware).
- Lines 37–50. Preserve wire status, problem semantics and bodyless HEAD responses. Avoid caching transient documents. [http](https://www.rfc-editor.org/rfc/rfc9110.html), [problem](https://www.rfc-editor.org/rfc/rfc9457.html), [head](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/HEAD), [cache](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control), [response](https://developer.mozilla.org/en-US/docs/Web/API/Response/Response), [retry](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After).
- Lines 51–63. Keep expected framework exceptions separate from unhandled errors. Isolate monitoring failures. [exception](https://hono.dev/docs/api/exception), [app](https://hono.dev/docs/api/hono), [sentry](https://docs.sentry.io/platforms/javascript/guides/cloudflare/).
- Lines 64–75. Exclude the probe from the gate. Verify maintenance lookup and propagation behavior. [middleware](https://hono.dev/docs/guides/middleware), [kv](https://developers.cloudflare.com/kv/concepts/how-kv-works/), [problem](https://www.rfc-editor.org/rfc/rfc9457.html).
- Lines 76–81. Limit offline recovery to failed public navigations. [fetch](https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch), [fallback](https://developer.chrome.com/docs/workbox/managing-fallback-responses).
- Lines 82–101. Require direct error status, correct title, visible heading and recovery link. [goto](https://playwright.dev/docs/api/class-page#page-goto), [role](https://playwright.dev/docs/locators), [title](https://www.w3.org/WAI/WCAG22/Understanding/page-titled.html), [missing](https://design-system.service.gov.uk/patterns/page-not-found-pages/).

### tests/error-pages.test.mjs

- Lines 1–23. Extract both examples and register the real handlers on a small test adapter. [test](https://nodejs.org/api/test.html), [app](https://hono.dev/docs/api/hono), [request](https://hono.dev/docs/guides/testing).
- Lines 24–43. Distinguish API routes and ordinary paths. Verify status and content metadata. [problem](https://www.rfc-editor.org/rfc/rfc9457.html), [cache](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control), [head](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/HEAD).
- Lines 44–58. Exercise maintenance bypass, known and unknown delays and HTML and API responses. [retry](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After), [http](https://www.rfc-editor.org/rfc/rfc9110.html), [middleware](https://hono.dev/docs/guides/middleware).
- Lines 59–73. Handle rejected and thrown reporting errors and preserve framework responses. [exception](https://hono.dev/docs/api/exception), [sentry](https://docs.sentry.io/platforms/javascript/guides/cloudflare/), [assert](https://nodejs.org/api/assert.html).
- Lines 74–80. Reject a success status or redirected error document. [goto](https://playwright.dev/docs/api/class-page#page-goto), [soft](https://developers.google.com/search/docs/crawling-indexing/http-network-errors), [assert](https://nodejs.org/api/assert.html).

## External boundary

A separate Hono 4.13.26 consumer exercised the handlers locally. Chromium followed the branded recovery link with JavaScript both enabled and disabled against intercepted responses. The site’s own layout, service worker, edge routing, maintenance propagation and reporting delivery require separate verification.
