## Decisions

The original example claimed zero violations with one finding and omitted two sizes. The new draft has no passing observations. Record each iteration in a separate directory and keep the expected release, pages, states and reviewer identities outside the submitted report. Check the raw files and compute a local result. The checker cannot establish real identity, completeness of an externally supplied scope, deployment provenance, visual quality or legal compliance by itself.

Use the existing bounded PNG reader with CSS-scaled captures. Separate hard evidence errors from genuine review failures. The tests use synthetic data. Independent Draft 2020-12 checks cover the submission, scope and negative controls.

## Section review

### templates/qa-report.json

- Lines 1–17. Replace contradictory example counts, hard-coded providers and launch flags with an incomplete versioned draft. [Object properties](https://json-schema.org/understanding-json-schema/reference/object) [Structured reviews](https://developers.openai.com/codex/noninteractive/)
- Lines 18–37. Capture small mobile viewport and full page separately. [Emulation](https://playwright.dev/docs/emulation) [Page screenshots](https://playwright.dev/docs/api/class-page#page-screenshot)
- Lines 38–56. Include the missing 390 CSS pixel width. [Emulation](https://playwright.dev/docs/emulation) [Visual comparisons](https://playwright.dev/docs/test-snapshots)
- Lines 57–75. Use portrait tablet dimensions. [Emulation](https://playwright.dev/docs/emulation) [Page screenshots](https://playwright.dev/docs/api/class-page#page-screenshot)
- Lines 76–94. Add landscape coverage at 1024 pixels. [Emulation](https://playwright.dev/docs/emulation) [Visual comparisons](https://playwright.dev/docs/test-snapshots)
- Lines 95–113. Capture laptop evidence and store the axe result per view. [Page screenshots](https://playwright.dev/docs/api/class-page#page-screenshot) [axe API](https://github.com/dequelabs/axe-core/blob/develop/doc/API.md)
- Lines 114–135. Include wide desktop and require manual interaction checks. [Playwright checks](https://playwright.dev/docs/best-practices) [WAI evaluation](https://www.w3.org/WAI/test-evaluate/)

### schemas/qa-report.schema.json

- Lines 1–55. Close the report, require the release and a real timestamp, and restrict digest shape. [Draft 2020-12](https://json-schema.org/draft/2020-12/json-schema-validation) [Object properties](https://json-schema.org/understanding-json-schema/reference/object) [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339.html)
- Lines 56–68. Bind paths to digests. [Node hashes](https://nodejs.org/api/crypto.html) [Object properties](https://json-schema.org/understanding-json-schema/reference/object)
- Lines 69–110. Use a separate scope with independent review identities. [Arrays](https://json-schema.org/understanding-json-schema/reference/array) [Structured reviews](https://developers.openai.com/codex/noninteractive/)
- Lines 111–134. Require six observations for each route and state. [Arrays](https://json-schema.org/understanding-json-schema/reference/array) [Emulation](https://playwright.dev/docs/emulation)
- Lines 135–182. Restrict widths and require both captures and browser checks. [Page screenshots](https://playwright.dev/docs/api/class-page#page-screenshot) [Accessibility testing](https://playwright.dev/docs/accessibility-testing)
- Lines 183–206. Require reviewer notes, bounded scores and matching capture digests. [Structured reviews](https://developers.openai.com/codex/noninteractive/) [Node hashes](https://nodejs.org/api/crypto.html)
- Lines 207–248. Preserve open findings with location, actual, expected and a proposed fix. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) [WAI evaluation](https://www.w3.org/WAI/test-evaluate/)

### bin/check-qa-report.mjs

- Lines 1–33. Decode UTF-8 and reject duplicate keys before interpreting observations. [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html) [JSON event visitor](https://github.com/microsoft/node-jsonc-parser)
- Lines 34–54. Check structure and reject uniform or transparent captures. [Draft 2020-12](https://json-schema.org/draft/2020-12/json-schema-validation) [PNG decoding](https://github.com/pngjs/pngjs)
- Lines 55–70. Verify origin, release, scope uniqueness and time interval. [URL](https://nodejs.org/api/url.html) [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339.html)
- Lines 71–89. Resolve real paths, check file identity, bound size and verify digests. [Node files](https://nodejs.org/api/fs.html) [Paths](https://nodejs.org/api/path.html) [Node hashes](https://nodejs.org/api/crypto.html)
- Lines 90–109. Check each canonical navigation, timestamp and category against project floors. [Lighthouse report type](https://raw.githubusercontent.com/GoogleChrome/lighthouse/main/types/lhr/lhr.d.ts) [Scoring](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring)
- Lines 110–129. Decode both captures at the intended dimensions and inspect axe output. [Page screenshots](https://playwright.dev/docs/api/class-page#page-screenshot) [PNG decoding](https://github.com/pngjs/pngjs) [axe result fields](https://raw.githubusercontent.com/dequelabs/axe-core/develop/doc/API.md)
- Lines 130–145. Verify all named reviewers, review hashes and open findings. [Structured reviews](https://developers.openai.com/codex/noninteractive/) [WAI evaluation](https://www.w3.org/WAI/test-evaluate/)
- Lines 146–156. Return a machine-readable verdict distinct from launch approval. [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html) [Node tests](https://nodejs.org/api/test.html)

### tests/qa-report.test.mjs

- Lines 1–47. Generate local PNG, Lighthouse and accessibility evidence. [PNG decoding](https://github.com/pngjs/pngjs) [Lighthouse report type](https://raw.githubusercontent.com/GoogleChrome/lighthouse/main/types/lhr/lhr.d.ts) [axe API](https://github.com/dequelabs/axe-core/blob/develop/doc/API.md)
- Lines 48–70. Exercise the real process and parse its results. [Node tests](https://nodejs.org/api/test.html) [Strict assertions](https://nodejs.org/api/assert.html)
- Lines 71–87. Exercise project thresholds and distinct findings. [Scoring](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring) [WAI evaluation](https://www.w3.org/WAI/test-evaluate/)
- Lines 88–116. Reject missing, stale, empty, redirected and misattributed evidence. [Node files](https://nodejs.org/api/fs.html) [Node hashes](https://nodejs.org/api/crypto.html) [Strict assertions](https://nodejs.org/api/assert.html)

### 07-quality-and-verification/completeness-verification.md

- Lines 1–19. Preserve the existing source review loop and require full verification after changes. [Playwright checks](https://playwright.dev/docs/best-practices) [Visual comparisons](https://playwright.dev/docs/test-snapshots)
- Lines 20–31. Use a separate expected inventory with distinct reviewers. [Object properties](https://json-schema.org/understanding-json-schema/reference/object) [Structured reviews](https://developers.openai.com/codex/noninteractive/)
- Lines 32–49. Describe the two-file interface, evidence limits and required captures. [Page screenshots](https://playwright.dev/docs/api/class-page#page-screenshot) [axe API](https://github.com/dequelabs/axe-core/blob/develop/doc/API.md) [Lighthouse reports](https://github.com/GoogleChrome/lighthouse/blob/main/docs/understanding-results.md)
- Lines 50–60. Keep the critique distinct from a complete release assessment. [Structured reviews](https://developers.openai.com/codex/noninteractive/) [WAI evaluation](https://www.w3.org/WAI/test-evaluate/)
- Lines 61–73. Align the six viewports with the template and checker. [Emulation](https://playwright.dev/docs/emulation)
- Lines 74–84. Distinguish visual findings, browser journeys and other approvals. [Playwright checks](https://playwright.dev/docs/best-practices) [Visual comparisons](https://playwright.dev/docs/test-snapshots)
- Lines 85–96. Check route-specific outcomes, visual comparisons and content quality. [Playwright checks](https://playwright.dev/docs/best-practices) [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- Lines 97–104. Keep field performance and manual accessibility evidence distinct from automated scores. [Web Vitals](https://web.dev/articles/vitals) [Lab and field](https://web.dev/articles/lab-and-field-data-differences) [Contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) [Accessibility testing](https://playwright.dev/docs/accessibility-testing)
- Lines 105–127. Retain business review, review budget and failure handling. [WAI evaluation](https://www.w3.org/WAI/test-evaluate/) [Playwright checks](https://playwright.dev/docs/best-practices)

### README.md

- Lines 285–285. Point the template index to the executable contract. [Draft 2020-12](https://json-schema.org/draft/2020-12/json-schema-validation)
