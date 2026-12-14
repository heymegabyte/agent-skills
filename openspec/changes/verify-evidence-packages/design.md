# Store private evidence packages

The former recipe placed recordings at public URLs and could list partial uploads.

## Section research

### 07-quality-and-verification/evidence-collection.md

- Lines 1–13. Keep a minimal run record and restrict artifact visibility. [privacy](https://developers.cloudflare.com/r2/buckets/public-buckets/), [capture](https://playwright.dev/docs/api/class-page#page-screenshot).
- Lines 14–35. Close the context before accessing local video and handle remote paths separately. [video](https://playwright.dev/docs/videos), [finalize](https://playwright.dev/docs/api/class-video), [capture](https://playwright.dev/docs/api/class-page#page-screenshot).
- Lines 36–66. Use opaque keys and limit buffered data before writing private artifacts. [uuid](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID), [r2](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/), [worker](https://developers.cloudflare.com/workers/platform/limits/), [limits](https://developers.cloudflare.com/r2/platform/limits/).
- Lines 67–88. Commit a manifest last and follow listing cursors across pages. [r2](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/), [consistency](https://developers.cloudflare.com/r2/reference/consistency/).
- Lines 89–99. Separate the private binding from application delivery and expiration policy. [binding](https://developers.cloudflare.com/r2/api/workers/workers-api-usage/), [privacy](https://developers.cloudflare.com/r2/buckets/public-buckets/), [lifecycle](https://developers.cloudflare.com/r2/buckets/object-lifecycles/).

### tests/evidence-packages.test.mjs

- Lines 1–43. Use small object doubles for rejected writes and pagination. [node](https://nodejs.org/api/test.html), [r2](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/).

### tests/evidence-packages.runtime.mjs

- Lines 1–26. Verify local recording bytes and closure after a failed journey. [video](https://playwright.dev/docs/videos), [finalize](https://playwright.dev/docs/api/class-video).

### tests/evidence-storage.runtime.mjs

- Lines 1–41. Use the installed Miniflare 5.20261208.1 Worker configuration and read back the stored manifest. [sim](https://developers.cloudflare.com/workers/testing/miniflare/), [r2](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/).

## External boundary

Local Chromium and simulated R2 cover lifecycle and storage behavior. Access decisions, retention and content review remain application responsibilities.
