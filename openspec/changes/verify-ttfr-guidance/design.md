## Measurement boundary

The example invokes a local command whose browser behavior is tested separately. The command recorder proves routing and exit aggregation. Production observations require an approved target, a full Lighthouse report and field data.

## Section review

### rules/ttfr-north-star.md

- Lines 1–32. Preserve discovery terms and define TTFR using the project FCP convention. [Front matter](https://jekyllrb.com/docs/front-matter/) [FCP](https://web.dev/articles/fcp)
- Lines 33–39. Separate internal targets from field sampling. [Web Vitals](https://web.dev/articles/vitals) [LCP](https://web.dev/articles/lcp) [INP](https://web.dev/articles/inp) [CLS](https://web.dev/articles/cls)
- Lines 40–47. Preserve project budgets and require measurement of rendering, CSS, image and font changes. [Rendering](https://web.dev/articles/rendering-on-the-web) [Critical CSS](https://web.dev/articles/extract-critical-css) [Optimize LCP](https://web.dev/articles/optimize-lcp) [Web fonts](https://web.dev/articles/font-best-practices)
- Lines 48–65. Use a single validator per target and run all supported widths even after a failure. [Bash](https://man7.org/linux/man-pages/man1/bash.1.html) [Throttling](https://github.com/GoogleChrome/lighthouse/blob/main/docs/throttling.md)
- Lines 66–73. State exact emulation settings, baseline key and limits of synthetic evidence. [Throttling](https://github.com/GoogleChrome/lighthouse/blob/main/docs/throttling.md) [Lab and field](https://web.dev/articles/lab-and-field-data-differences)
- Lines 74–91. Apply performance and numeric assertions to a full report. [Scoring](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring) [LHCI](https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/configuration.md)
- Lines 92–94. Remove the unsupported navigation INP assertion and clarify CDP page ownership. [INP](https://web.dev/articles/inp) [Playwright Page](https://playwright.dev/docs/api/class-page) [Browser context](https://playwright.dev/docs/api/class-browsercontext)
- Lines 95–100. Confirm the actual LCP candidate and honor motion preferences. [LCP](https://web.dev/articles/lcp) [Video](https://web.dev/articles/lazy-loading-video) [Motion preferences](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)
- Lines 101–113. Match the responsive preload with image candidates. [Responsive preload](https://web.dev/articles/preload-responsive-images) [Optimize LCP](https://web.dev/articles/optimize-lcp)
- Lines 114–118. Connect interaction, rendering, quality and journey guidance. [Web Vitals](https://web.dev/articles/vitals) [Lab and field](https://web.dev/articles/lab-and-field-data-differences)

### tests/ttfr-guidance.test.mjs

- Lines 1–27. Extract the Bash block and exercise it with an isolated [child process](https://nodejs.org/api/child_process.html). Record all arguments and simulate clean, failing and unusable measurements.
- Lines 28–38. Parse the [Lighthouse CI assertions](https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/configuration.md) and check the internal budgets and the field evidence boundary.
