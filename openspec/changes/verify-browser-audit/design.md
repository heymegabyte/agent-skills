# Collect reproducible browser evidence

The guide injected a remote script and conflated navigation timing with field experience.

## Section research

### 07-quality-and-verification/chrome-and-browser-workflows.md

- Lines 1–14. Choose a tool by scope, available operations and output type. [mcp](https://github.com/microsoft/playwright-mcp), [extract](https://docs.firecrawl.dev/features/scrape), [search](https://docs.firecrawl.dev/features/search), [devtools](https://developer.chrome.com/docs/devtools/performance).
- Lines 15–34. Observe failures and HTTP errors on a controlled page using local accessibility tooling. [response](https://playwright.dev/docs/api/class-response), [errors](https://playwright.dev/docs/api/class-page#page-event-page-error), [axe](https://playwright.dev/docs/accessibility-testing), [network](https://playwright.dev/docs/network).
- Lines 35–56. Require the intended direct navigation, visible heading and complete scan. [locators](https://playwright.dev/docs/locators), [response](https://playwright.dev/docs/api/class-response), [axe](https://playwright.dev/docs/accessibility-testing).
- Lines 57–64. Pair automated findings with manual review and visual comparisons. [manual](https://www.w3.org/WAI/test-evaluate/tools/selecting/), [axe](https://playwright.dev/docs/accessibility-testing), [screens](https://playwright.dev/docs/screenshots), [emulate](https://playwright.dev/docs/emulation).
- Lines 65–70. Distinguish document timing, diagnostic traces, lab audits and field metrics. [navigation](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceNavigationTiming), [devtools](https://developer.chrome.com/docs/devtools/performance), [audit](https://developer.chrome.com/docs/lighthouse/overview), [perf](https://web.dev/articles/vitals).
- Lines 71–76. Bound research and verify relevant visible metadata without fixed quotas. [robots](https://www.rfc-editor.org/rfc/rfc9309), [seo](https://developers.google.com/search/docs/appearance/title-link), [snippet](https://developers.google.com/search/docs/appearance/snippet), [schema](https://developers.google.com/search/docs/appearance/structured-data/sd-policies), [extract](https://docs.firecrawl.dev/features/scrape).

### tests/browser-audit.test.mjs

- Lines 1–28. Check malformed records, HTTP failures and listener cleanup. [node](https://nodejs.org/api/test.html), [errors](https://playwright.dev/docs/api/class-page#page-event-page-error), [response](https://playwright.dev/docs/api/class-response).

### tests/browser-audit.runtime.mjs

- Lines 1–36. Run local axe on synthetic documents and verify missing button names, console errors and failed responses. [axe](https://playwright.dev/docs/accessibility-testing), [network](https://playwright.dev/docs/network), [roles](https://www.w3.org/WAI/ARIA/apg/patterns/button/).

## External boundary

Playwright 1.66.0, Chromium and @axe-core/playwright 4.14.1 ran locally. No production pages, hosted browser services, screen readers or field data were evaluated.
