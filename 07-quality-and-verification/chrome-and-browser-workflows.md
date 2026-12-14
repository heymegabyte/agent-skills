---
name: "Chrome and Browser Workflows"
description: "Choose browser tools, verify document identity, collect runtime findings and review accessibility and performance evidence."
updated: "2026-12-14"
---

# Chrome and browser workflows

## Pick a tool by outcome

- Use available search and extraction tools for public text. Compare the source page with extracted text before quoting a claim.
- Use Playwright for repeatable browser journeys. With Playwright MCP, inspect the installed tool list and refresh the accessibility snapshot after navigation or a state change.
- Use Chrome DevTools for traces and network inspection. Use authorized native controls for browser chrome outside the page. Keep browser profiles and test data isolated.

## Exercise the rendered journey

Set the viewport before navigation. Begin at the homepage and follow actual links. Check the HTTP response, final URL, visible heading and a route-specific readiness signal. Exercise the [form matrix](testing-matrices.md) and [control sweep](ui-completeness-sweep.md).

For an audited document expected to return a direct 200, supply the exact absolute URL and a unique level-one heading. Use a new page in a Playwright browser context. Install the reviewed `@axe-core/playwright` dependency in the test project and supply its `AxeBuilder` export.

```js
export async function audit(page, url, heading, AxeBuilder) {
  const errors = [];
  const onError = () => errors.push('uncaught exception');
  const onConsole = message => {
    if (message.type() === 'error') errors.push('console error');
  };
  const onFailed = () => errors.push('request failed');
  const onResponse = response => {
    if (response.status() >= 400) errors.push('HTTP ' + response.status());
  };
  const listeners = [
    ['pageerror', onError], ['console', onConsole],
    ['requestfailed', onFailed], ['response', onResponse],
  ];
  for (const [name, handler] of listeners) page.on(name, handler);
  try {
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
    if (response?.status() !== 200 || page.url() !== url || response.request().redirectedFrom()) {
      throw Error('Unexpected document');
    }
    await page.getByRole('heading', { level: 1, name: heading, exact: true })
      .waitFor({ state: 'visible', timeout: 5000 });
    const { violations, incomplete } = await new AxeBuilder({ page }).analyze();
    return { errors, violations, incomplete };
  } finally {
    for (const [name, handler] of listeners) page.off(name, handler);
  }
}

export function requireClean(report) {
  for (const key of ['errors', 'violations', 'incomplete']) {
    if (!Array.isArray(report[key]) || report[key].length) throw Error('Review ' + key);
  }
}
```

## Interpret findings

- Inspect the report before calling `requireClean`. Incomplete axe results need manual assessment. A blocked automated check cannot establish a violation by itself. Keep reviewed exceptions separate from the raw result.
- The sample observes events through the initial scan only. Extend the observation window for lazy content, transitions and submissions. Capture redacted diagnostics and resolve unexpected failures.
- Repeat analysis in dialogs, expanded menus and failure states. Test keyboard navigation, zoom, focus order and screen readers per the [accessibility gate](accessibility-gate.md).
- Store viewport and full-page images at all six [matrix widths](testing-matrices.md) before and after deployment. Verify the intended release and compare consistent states.

## Performance and diagnostics

Use navigation timing for document milestones. Inspect network waterfalls and record an interaction trace in DevTools. Run the configured Lighthouse audits separately. Compare field LCP, INP and CLS at the 75th percentile by device class. Mark unavailable field data explicitly.

Check the manifest, service worker and icons on applicable applications. Record actual browser and OS versions, network conditions, route and build. A passing lab navigation cannot certify real-user interaction latency.

## Public research and SEO

- Respect permitted scope, robots directives and site-specific request limits. Stop on access restrictions. Keep private pages and submitted user data out of public extraction services.
- For comparison research, record source URL, observation date, region, product tier and the visible claim. Verify price and feature qualifiers at the source. Attribute quotations and summarize in original language.
- Verify titles and summaries against the page purpose. Check canonical and alternate links, headings, previews and navigable internal routes. Include structured data only for supported visible facts. Avoid fixed character or schema-count quotas.
- Keep design evidence, functional checks and research citations distinct. Report gaps and reproduce browser failures against the same release.
