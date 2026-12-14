# Measure field and asset budgets separately

The original browser test merely navigated to a URL. An empty assertion set and unconditional defaults gave no evidence about responsiveness. Local targets follow `_kernel/standards.md` and `rules/quality-metrics.md`.

## Section research

### 07-quality-and-verification/performance-optimization.md

- Lines 1–17. Separate release traces, synthetic profiles and published field cohorts. [vitals](https://web.dev/articles/vitals), [lh](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring), [field](https://web.dev/articles/lab-and-field-data-differences), [playwright](https://playwright.dev/docs/emulation), [crux](https://developer.chrome.com/docs/crux/api).
- Lines 18–27. Count observed values and preserve inclusive good thresholds. [thresholds](https://web.dev/articles/defining-core-web-vitals-thresholds), [library](https://github.com/GoogleChrome/web-vitals), [inp](https://web.dev/articles/optimize-inp).
- Lines 28–35. Compare consistent gzip and selected resource sizes with route budgets. [bytes](https://nodejs.org/api/zlib.html), [resources](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceResourceTiming/encodedBodySize), [image](https://web.dev/articles/serve-responsive-images).
- Lines 36–59. Require per-metric coverage and valid samples before calculating percentiles. [numeric](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite), [vitals](https://web.dev/articles/vitals), [library](https://github.com/GoogleChrome/web-vitals).
- Lines 60–81. Check aggregate byte totals and the hero independently. [bytes](https://nodejs.org/api/zlib.html), [resources](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceResourceTiming/encodedBodySize), [priority](https://web.dev/articles/fetch-priority).
- Lines 82–90. Locate loading bottlenecks per phase. [lcp](https://web.dev/articles/optimize-lcp), [priority](https://web.dev/articles/fetch-priority), [image](https://web.dev/articles/serve-responsive-images), [css](https://web.dev/articles/extract-critical-css).
- Lines 91–96. Trace input, processing and presentation separately. [inp](https://web.dev/articles/optimize-inp), [long](https://web.dev/articles/optimize-long-tasks), [visibility](https://web.dev/articles/content-visibility).
- Lines 97–101. Reserve layout and review font fallback shifts. [cls](https://web.dev/articles/optimize-cls), [font](https://web.dev/articles/font-best-practices).
- Lines 102–104. Use framework-supported split points and selective connection hints. [tanstack](https://tanstack.com/router/latest/docs/framework/react/guide/code-splitting), [vite](https://vite.dev/guide/features.html), [hints](https://web.dev/articles/preconnect-and-dns-prefetch).
- Lines 105–109. Verify delivery, upload sizes and CPU separately. [compression](https://developers.cloudflare.com/speed/optimization/content/compression/), [cache](https://developers.cloudflare.com/cache/concepts/default-cache-behavior/), [browser](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control), [wrangler](https://developers.cloudflare.com/workers/wrangler/commands/workers/), [worker](https://developers.cloudflare.com/workers/platform/limits/), [monitor](https://developers.cloudflare.com/workers/observability/metrics-and-analytics/), [timing](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Server-Timing).
- Lines 110–112. Repeat the journey and report uncertainty. [field](https://web.dev/articles/lab-and-field-data-differences), [playwright](https://playwright.dev/docs/emulation).

### tests/performance-budgets.test.mjs

- Lines 1–26. Run the exported JavaScript and check both thresholds. [test](https://nodejs.org/api/test.html), [thresholds](https://web.dev/articles/defining-core-web-vitals-thresholds).
- Lines 27–44. Reject missing, sparse and invalid observations and regressions. [numeric](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite), [vitals](https://web.dev/articles/vitals).
- Lines 45–58. Check byte totals at the cap and with an over-budget image or script. [resources](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceResourceTiming/encodedBodySize), [bytes](https://nodejs.org/api/zlib.html).
- Lines 59–71. Reject unknown sizes, sparse inventories and invalid hero indexes. [numeric](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite), [resources](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceResourceTiming/encodedBodySize).

## External boundary

The examples verify supplied inputs. They cannot prove asset discovery, actual deployed performance, sample representativeness or plan limits for a particular account.
