## Decision

Measure the repository's named 3G profile with request-level throttling at all six widths. Keep FCP and LCP separate. The budget is local policy. This CLI cannot establish field Core Web Vitals, INP or a production deployment.

The old code accepted unavailable paints, rounded fractional overages down, ignored malformed option suffixes and lost colliding files. It used a default launcher import and misplaced audit settings. All five offline tests failed on that implementation.

## Reviewed sections

### bin/validate-ttfr.mjs

- Lines 1–25. Document both budgets and exit meanings. [First contentful paint](https://web.dev/articles/fcp) and [Largest contentful paint](https://web.dev/articles/lcp) describe distinct events.
- Lines 26–42. Use a versioned measurement profile and emit one JSON value per line. [NDJSON serialization](https://github.com/ndjson/ndjson-spec)
- Lines 43–74. Reject repeated options, unsupported breakpoints, malformed integers and URLs with embedded credentials. [Node option parsing](https://nodejs.org/api/util.html) and [WHATWG URL](https://nodejs.org/api/url.html)
- Lines 75–83. Check named launch and default audit exports before any run. [Lighthouse programmatic example](https://raw.githubusercontent.com/GoogleChrome/lighthouse/main/docs/readme.md) and [Module imports](https://nodejs.org/api/esm.html)
- Lines 84–96. Select the correct form factor, associated user agent and six viewport widths. [Default settings](https://raw.githubusercontent.com/GoogleChrome/lighthouse/main/core/config/constants.js) and [User agent resolution](https://raw.githubusercontent.com/GoogleChrome/lighthouse/main/core/config/config-helpers.js)
- Lines 84–96. DevTools applies 100 ms request latency, 1536/750 kbps and 6× CPU slowdown. [Throttling modes](https://raw.githubusercontent.com/GoogleChrome/lighthouse/main/docs/throttling.md) and [Setting units](https://raw.githubusercontent.com/GoogleChrome/lighthouse/main/types/lhr/settings.d.ts)
- Lines 97–121. Supply settings in the third argument. Verify the requested URL and effective settings, then close Chrome even on errors. [Lighthouse configuration](https://raw.githubusercontent.com/GoogleChrome/lighthouse/main/docs/configuration.md), [Report type](https://raw.githubusercontent.com/GoogleChrome/lighthouse/main/types/lhr/lhr.d.ts) and [Launcher lifecycle](https://raw.githubusercontent.com/GoogleChrome/chrome-launcher/main/README.md)
- Lines 122–143. Require numeric paints in milliseconds. Retain optional diagnostics when present. [Audit result semantics](https://raw.githubusercontent.com/GoogleChrome/lighthouse/main/types/lhr/audit-result.d.ts), [LCP implementation](https://raw.githubusercontent.com/GoogleChrome/lighthouse/main/core/audits/metrics/largest-contentful-paint.js) and [FCP implementation](https://raw.githubusercontent.com/GoogleChrome/lighthouse/main/core/audits/metrics/first-contentful-paint.js)
- Lines 144–160. Select by timestamp, URL, viewport, profile and Lighthouse version. Isolate broken lines within a file. [Directory entries](https://nodejs.org/api/fs.html) and [Line framing](https://github.com/ndjson/ndjson-spec)
- Lines 161–171. Apply inclusive budgets and a strict five percent regression boundary after [finite number validation](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 172–201. Use an exclusive write and distinct identifier so simultaneous samples survive. Emit the same record and timestamp. [UUID generation](https://nodejs.org/api/crypto.html) and [File flags](https://nodejs.org/api/fs.html)
- Lines 202–206. Set the [process exit code](https://nodejs.org/api/process.html) so pending output can drain.

### tests/ttfr-validation.test.mjs

- Lines 1–20. Copy the CLI into a disposable [temporary directory](https://nodejs.org/api/fs.html) with local modules and [test cleanup](https://nodejs.org/api/test.html).
- Lines 21–48. Supply synthetic Chrome and [Lighthouse reports](https://raw.githubusercontent.com/GoogleChrome/lighthouse/main/types/lhr/lhr.d.ts) and a frozen timestamp for collision checks.
- Lines 49–59. Execute a bounded [child process](https://nodejs.org/api/child_process.html) with only fixture data in its environment.
- Lines 60–70. Exercise [invalid arguments](https://nodejs.org/api/util.html) and verify dependency checks leave no browser events or history.
- Lines 71–88. Check all widths, port, network, storage reset, CPU and cleanup against [Lighthouse settings](https://raw.githubusercontent.com/GoogleChrome/lighthouse/main/types/lhr/settings.d.ts).
- Lines 89–96. Force missing, invalid, wrong-unit and failed [audit results](https://raw.githubusercontent.com/GoogleChrome/lighthouse/main/types/lhr/audit-result.d.ts) and verify Chrome closes.
- Lines 97–111. Check exact budget edges, fractional overage and equal-time writes with [deep equality](https://nodejs.org/api/assert.html).
- Lines 112–121. Exercise regression boundaries, malformed [NDJSON lines](https://github.com/ndjson/ndjson-spec) and profile isolation.

## Verification limits

The fixture checks the CLI, including exit codes and file contents, without contacting a site or launching Chrome. Runtime browser support, effective device performance and live thresholds require separate measurements. Only records with the new profile and matching Lighthouse version can be baselines.
