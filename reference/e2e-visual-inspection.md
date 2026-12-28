# Visual inspection with Playwright

Use a stable browser version, operating system, device scale, fonts, fixture data and viewport for [snapshot comparisons](https://playwright.dev/docs/test-snapshots). Keep the initial viewport and full-page captures separate.

## Reproducible sampling

Always check critical routes, changed states and new components. Sample additional steps deterministically. Keep shard assignment out of the seed so changing worker count or [sharding](https://playwright.dev/docs/test-sharding) leaves coverage unchanged.

```ts
import { createHash } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('booking starts from the homepage', async ({ page }, info) => {
  await page.goto('/');
  const start = page.getByRole('link', { name: 'Book now' });
  await expect(start).toBeVisible();
  const seed = JSON.stringify([info.project.name, info.titlePath, 'booking-link']);
  const sample = createHash('sha256').update(seed).digest().readUInt32BE(0) / 2 ** 32;
  if (sample < 0.3) await expect(start).toHaveScreenshot('booking-link.png');

  await start.click();
  await expect(page.getByRole('heading', { name: 'Book a visit' })).toBeVisible();
  await expect(page).toHaveScreenshot('booking.png', {
    animations: 'disabled',
    caret: 'hide',
    threshold: 0.1,
    maxDiffPixelRatio: 0.005,
  });
  const path = info.outputPath('booking-full.png');
  await page.screenshot({ path, fullPage: true, animations: 'disabled' });
  await info.attach('booking-full', { path, contentType: 'image/png' });
});
```

- Replace the example labels with actual accessible names. Configure the project base URL and viewport before navigation.
- [Threshold](https://playwright.dev/docs/api/class-pageassertions) determines how different an individual pixel must be to count. The ratio limits the fraction of counted pixels. Review proposed baselines and keep automatic snapshot updates off during verification.
- Use [test-specific output paths](https://playwright.dev/docs/api/class-testinfo) to isolate workers. Preserve diffs and original captures from failed attempts. Do not edit the DOM to hide failures.

## Review the rendered release

1. Capture each required route, state, theme and viewport with synthetic data. Exercise keyboard navigation and record loading, errors and focus before judging screenshots.
2. Run `bash scripts/gpt4o-vision-analyze.sh "$SCREENSHOT"` from the skills checkout for an approved, non-sensitive PNG. The helper uses the subscription launcher and [structured CLI output](https://developers.openai.com/codex/noninteractive/).
3. Record the release, viewport, state, capture hash, reviewer, review version, score, issue evidence and unknowns. Keep receipts separate per worker and merge after all shards finish. A route name alone cannot establish freshness.
4. Require a score of at least 9/10 and no unresolved findings. Treat an unavailable reviewer or invalid receipt as incomplete. A null measurement still needs verification.

## Measure accessibility independently

Run [axe checks](https://playwright.dev/docs/accessibility-testing) against the page as delivered. Include dialogs, menus and failed submissions. Keep original violations and record untested cross-origin frames. Pair automated results with keyboard and assistive technology checks.

- Verify [text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) using rendered foreground and background colors. Normal text requires 4.5:1 and large text 3:1 where the criterion applies.
- Measure [target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) in CSS pixels and document applicable spacing or other exceptions. Test [visible focus](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) through actual keyboard interaction.
