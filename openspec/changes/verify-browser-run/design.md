# Browser Run output checks

The original guide returned an upstream error as a cacheable image. Its session example retained an in-memory browser and leaked pages on failure. The revised build job checks a binary prefix and the browser fixture closes on every path. Full artifact validation belongs to the consumer.

## Section research

### 05-architecture-and-stack/cf-browser-rendering.md

- Lines 1–27. Keep both capture modes discoverable. [puppeteer](https://developers.cloudflare.com/browser-run/puppeteer/), [screenshot-endpoint](https://developers.cloudflare.com/browser-run/quick-actions/screenshot-endpoint/).
- Lines 28–33. Account for idle sessions and independent plan constraints. [pricing](https://developers.cloudflare.com/browser-run/pricing/), [limits](https://developers.cloudflare.com/browser-run/limits/).
- Lines 34–55. Select fixed inputs and canonical endpoints, including HTML cards. [screenshot-endpoint](https://developers.cloudflare.com/browser-run/quick-actions/screenshot-endpoint/), [pdf-endpoint](https://developers.cloudflare.com/browser-run/quick-actions/pdf-endpoint/).
- Lines 56–66. Require a complete successful response and bound the request. [ok](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok), [timeout](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static).
- Lines 67–77. Reject mismatched file signatures before considering promotion. [png](https://www.w3.org/TR/png-3/), [format](https://www.rfc-editor.org/rfc/rfc8118.html).
- Lines 78–88. Use a named binding with the consumer’s compatibility settings. [config](https://developers.cloudflare.com/browser-run/reference/configuration/), [puppeteer](https://developers.cloudflare.com/browser-run/puppeteer/).
- Lines 89–101. Check navigation status, wait for visible content and read plain text. [goto](https://pptr.dev/api/puppeteer.page.goto), [selector](https://pptr.dev/api/puppeteer.page.waitforselector), [evaluate](https://pptr.dev/guides/javascript-execution).
- Lines 102–110. Capture print and screen separately and close the browser. [screenshot](https://pptr.dev/api/puppeteer.page.screenshot), [pdf](https://pptr.dev/api/puppeteer.page.pdf), [puppeteer](https://developers.cloudflare.com/browser-run/puppeteer/).
- Lines 111–117. Separate reuse and delivery from one-shot capture. [reuse](https://developers.cloudflare.com/browser-run/features/reuse-sessions/), [limits](https://developers.cloudflare.com/browser-run/limits/), [cache](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control).

### tests/browser-run.test.mjs

- Lines 1–28. Run the actual snippets and compare verbs, paths and payloads. [test](https://nodejs.org/api/test.html), [screenshot-endpoint](https://developers.cloudflare.com/browser-run/quick-actions/screenshot-endpoint/), [pdf-endpoint](https://developers.cloudflare.com/browser-run/quick-actions/pdf-endpoint/).
- Lines 29–40. Exercise partial results and format mismatches. [ok](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok), [png](https://www.w3.org/TR/png-3/), [format](https://www.rfc-editor.org/rfc/rfc8118.html).
- Lines 41–62. Observe closure on success and simulated failure. [goto](https://pptr.dev/api/puppeteer.page.goto), [puppeteer](https://developers.cloudflare.com/browser-run/puppeteer/).

### tests/browser-run.runtime.mjs

- Lines 1–40. Use a local Chromium fixture with intercepted responses to verify dimensions, PDF signature, heading and closure. [intercept](https://pptr.dev/guides/network-interception), [screenshot](https://pptr.dev/api/puppeteer.page.screenshot), [pdf](https://pptr.dev/api/puppeteer.page.pdf).

### package.json

- Lines 61–61. Register the four new tests in the catalog command. [test](https://nodejs.org/api/test.html).

### bin/check-package-closure.mjs

- Lines 91–94. Require the four guides in packaged catalog validation. [pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/).

## External boundary

The local runtime used puppeteer-core 26.1.0 and a Chromium headless shell. Hosted calls, quotas and billing remain untested.
