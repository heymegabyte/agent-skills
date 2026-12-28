## Decisions

- Apply the [WCAG 2.2 conformance requirements](https://www.w3.org/TR/WCAG22/#conformance-reqs) to complete pages and processes, including manual assessments.
- Preserve first failures and [Playwright retry results](https://playwright.dev/docs/test-retries). Record skips and untested cases explicitly.
- Separate [Core Web Vitals](https://web.dev/articles/vitals) field percentiles from Lighthouse runs and project budgets.
- Use [Google search requirements](https://developers.google.com/search/docs/appearance/ai-features) for eligibility. Check crawler access separately from provider selection.

## Verification

Run profile validation, instruction checks and targeted counterexamples. Check the regenerated architecture map during integration.
