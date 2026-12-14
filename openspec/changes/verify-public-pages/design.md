# Explicit page verification

An offline curl stub returned 404 on every legacy route. The old command reported fourteen failures and exited zero. The replacement reads the same local path list for both tools and distinguishes page failures from setup errors.

Keep Node 24.2 or newer for the CLI entry guard. Run browser checks in the trusted consumer project so its Playwright version selects the matching browser. The optional visible selector covers asynchronous readiness. A load event alone cannot prove interaction coverage.

## Section research

### 15-site-generation/check-routes.sh

- Lines 1–5. Resolve the companion module relative to the wrapper and return its exit status. [man7.org bash.1](https://man7.org/linux/man-pages/man1/bash.1.html), [nodejs.org process](https://nodejs.org/api/process.html).

### 15-site-generation/_public-pages.mjs

- Lines 1–5. Fail on runtimes without the main-module check. [nodejs.org esm](https://nodejs.org/api/esm.html), [nodejs.org fs](https://nodejs.org/api/fs.html).
- Lines 6–14. Accept only a site origin and an explicit local JSON array. [nodejs.org url](https://nodejs.org/api/url.html), [www.rfc-editor.org rfc8259](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 15–28. Canonicalize Unicode and reject ambiguous paths before issuing a request. [url.spec.whatwg.org url.spec.whatwg.org](https://url.spec.whatwg.org/), [nodejs.org url](https://nodejs.org/api/url.html).
- Lines 29–45. Bound simultaneous work and retain input order after partial failures. [nodejs.org globals](https://nodejs.org/api/globals.html), [nodejs.org test](https://nodejs.org/api/test.html).
- Lines 46–51. Request the planned URL with manual redirects and a deadline. [developer.mozilla.org fetch](https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch), [developer.mozilla.org timeout_static](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static), [www.rfc-editor.org rfc9110](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 52–63. Report exact HTTP failures and let streams drain before exit. [developer.mozilla.org status](https://developer.mozilla.org/en-US/docs/Web/API/Response/status), [nodejs.org process](https://nodejs.org/api/process.html).

### 15-site-generation/scan-assets.mjs

- Lines 1–11. Keep query strings out of resource identifiers. [nodejs.org url](https://nodejs.org/api/url.html), [playwright.dev library](https://playwright.dev/docs/library).
- Lines 12–21. Use independent browser contexts and separate warnings from exceptions. [playwright.dev class-browsercontext](https://playwright.dev/docs/api/class-browsercontext), [playwright.dev class-page](https://playwright.dev/docs/api/class-page), [playwright.dev class-consolemessage](https://playwright.dev/docs/api/class-consolemessage).
- Lines 22–28. Capture both transport failure and an HTTP error response. [playwright.dev class-request](https://playwright.dev/docs/api/class-request), [playwright.dev class-response](https://playwright.dev/docs/api/class-response).
- Lines 29–39. Check document status, redirect history, visible readiness and final URL. [playwright.dev navigations](https://playwright.dev/docs/navigations), [playwright.dev class-locator](https://playwright.dev/docs/api/class-locator), [playwright.dev actionability](https://playwright.dev/docs/actionability), [playwright.dev class-request](https://playwright.dev/docs/api/class-request).
- Lines 40–44. Close the context even on failure. [playwright.dev class-browsercontext](https://playwright.dev/docs/api/class-browsercontext).
- Lines 45–57. Resolve browser dependencies in the consuming project. [nodejs.org module](https://nodejs.org/api/module.html), [playwright.dev library](https://playwright.dev/docs/library), [playwright.dev browsers](https://playwright.dev/docs/browsers).
- Lines 58–64. Close the browser after the bounded queue. [playwright.dev library](https://playwright.dev/docs/library), [playwright.dev best-practices](https://playwright.dev/docs/best-practices).
- Lines 65–81. Report individual failures and the aggregate exit. [nodejs.org process](https://nodejs.org/api/process.html), [playwright.dev class-consolemessage](https://playwright.dev/docs/api/class-consolemessage).

### tests/public-pages.test.mjs

- Lines 1–22. Create and remove local JSON fixtures. [nodejs.org test](https://nodejs.org/api/test.html), [nodejs.org fs](https://nodejs.org/api/fs.html).
- Lines 23–31. Observe both output streams and the child exit. [nodejs.org child_process](https://nodejs.org/api/child_process.html), [nodejs.org events](https://nodejs.org/api/events.html).
- Lines 32–39. Use ephemeral loopback ports. [nodejs.org http](https://nodejs.org/api/http.html), [nodejs.org net](https://nodejs.org/api/net.html).
- Lines 40–47. Check missing inputs without invoking a browser. [nodejs.org process](https://nodejs.org/api/process.html), [nodejs.org test](https://nodejs.org/api/test.html).
- Lines 48–59. Test path equivalence, noncanonical inputs and origin validation. [url.spec.whatwg.org url.spec.whatwg.org](https://url.spec.whatwg.org/), [www.rfc-editor.org rfc8259](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 60–67. Prove invalid plans issue no partial requests. [nodejs.org http](https://nodejs.org/api/http.html), [nodejs.org test](https://nodejs.org/api/test.html).
- Lines 68–84. Distinguish redirects and late missing posts from successful responses. [www.rfc-editor.org rfc9110](https://www.rfc-editor.org/rfc/rfc9110.html), [developer.mozilla.org fetch](https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch).
- Lines 85–99. Verify worker limits and ordered results under partial failure. [nodejs.org test](https://nodejs.org/api/test.html), [nodejs.org globals](https://nodejs.org/api/globals.html).
- Lines 100–108. Check cleanup when opening a page fails. [playwright.dev class-browsercontext](https://playwright.dev/docs/api/class-browsercontext), [nodejs.org test](https://nodejs.org/api/test.html).

### tests/public-pages.browser.mjs

- Lines 1–10. Use Chromium from the test project. [nodejs.org test](https://nodejs.org/api/test.html), [playwright.dev library](https://playwright.dev/docs/library).
- Lines 11–28. Serve only controlled local documents, errors and delayed readiness. [nodejs.org http](https://nodejs.org/api/http.html), [nodejs.org net](https://nodejs.org/api/net.html).
- Lines 29–44. Execute the actual CLI with an ephemeral project plan. [nodejs.org child_process](https://nodejs.org/api/child_process.html), [nodejs.org fs](https://nodejs.org/api/fs.html).
- Lines 45–53. Require a clean run plus failures for a later post, redirect and script errors. [playwright.dev class-consolemessage](https://playwright.dev/docs/api/class-consolemessage), [playwright.dev class-response](https://playwright.dev/docs/api/class-response), [playwright.dev navigations](https://playwright.dev/docs/navigations).

### 15-site-generation/SKILL.md

- Lines 130–133. Align the local visual target with the project release gate. [playwright.dev best-practices](https://playwright.dev/docs/best-practices), [sre.google release-engineering](https://sre.google/sre-book/release-engineering/).
- Lines 138–142. Route consumers to the shared verification contract. [agentskills.io specification](https://agentskills.io/specification), [spec.commonmark.org 0.31.2](https://spec.commonmark.org/0.31.2/), [playwright.dev library](https://playwright.dev/docs/library).

### 15-site-generation/build-prompts.md

- Lines 363–373. Keep the release plan independent from observed deployment output. [sre.google release-engineering](https://sre.google/sre-book/release-engineering/), [playwright.dev browsers](https://playwright.dev/docs/browsers), [url.spec.whatwg.org url.spec.whatwg.org](https://url.spec.whatwg.org/).
- Lines 374–378. Invoke both commands using explicit inputs. [man7.org bash.1](https://man7.org/linux/man-pages/man1/bash.1.html), [playwright.dev library](https://playwright.dev/docs/library).
- Lines 379–384. Separate readiness, configuration, release identity and user outcomes. [playwright.dev class-locator](https://playwright.dev/docs/api/class-locator), [playwright.dev class-response](https://playwright.dev/docs/api/class-response), [vite.dev env-and-mode](https://vite.dev/guide/env-and-mode), [developers.cloudflare.com server-side-validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).

### package.json

- Lines 61–61. Register the five offline suites in the existing catalog. [docs.npmjs.com package-json](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/), [nodejs.org test](https://nodejs.org/api/test.html).

### bin/check-package-closure.mjs

- Lines 93–95. Require the shell wrapper, validators and companion modules in the extracted package. [docs.npmjs.com npm-pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/).

## Limits

The browser test uses a local HTTP server. The release commands require the caller to supply the complete public inventory. They do not establish production release identity, TLS configuration, endpoint authorization or application outcomes.
