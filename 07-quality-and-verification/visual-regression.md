---
name: "Visual Regression Testing"
version: "2.1.0"
updated: "2026-12-14"
description: "Compare reviewed viewport and full-page screenshots across six sizes. Check content readiness and keep baseline updates separate from verification."
---

# Visual regression testing

## Choose the comparison

Use [Playwright snapshots](https://playwright.dev/docs/test-snapshots) for local route and journey comparisons. Pin the runner image, browser build, headless mode, fonts, dependency lock and fixture data.

- Use [Chromatic](https://www.chromatic.com/docs/playwright/) for an existing component review workflow or [Percy](https://www.browserstack.com/docs/percy/integrate/playwright) for approved hosted comparisons. Confirm data handling and costs before uploading.
- Use [pixelmatch](https://github.com/mapbox/pixelmatch) directly for custom comparisons of decoded equal-size images. Reject dimension changes explicitly. Preserve the original images alongside the diff.

## Prepare the baseline

1. Record the release, environment, route, state, theme and fixture revision. Use synthetic content and a fresh output directory.
2. Define a separate test for each state. Verify the user-visible outcome before comparing pixels. Check keyboard focus, reduced motion and interaction behavior separately.
3. Keep reviewed snapshots under version control. Record the approval and why each changed image should become the new reference.

## Run six isolated projects

In a consuming project with a locked `@playwright/test`, save the following three files. Start the local application at `http://127.0.0.1:4173` with a stable homepage heading of “Welcome”. Adapt both expectations to the approved fixture.

### visual.mjs

```js
const sizes = [
  [375, 667], [390, 844], [768, 1024], [1024, 768], [1280, 720], [1920, 1080],
];

export const config = {
  testDir: './e2e',
  testMatch: '**/visual.spec.mjs',
  updateSnapshots: 'none',
  timeout: 30000,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    browserName: 'chromium',
    deviceScaleFactor: 1,
    locale: 'en-US',
    timezoneId: 'UTC',
    colorScheme: 'dark',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  projects: sizes.map(([width, height]) => ({
    name: 'chromium-' + width + 'x' + height,
    use: { viewport: { width, height } },
  })),
};

export async function verifyHome(page, expect) {
  const response = await page.goto('/', { waitUntil: 'domcontentloaded' });
  if (response?.status() !== 200) throw Error('Homepage unavailable');
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome', exact: true })).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
    const images = Array.from(document.images).filter(image => image.getClientRects().length);
    await Promise.all(images.map(image => image.decode()));
  });
  for (const [suffix, fullPage] of [['view', false], ['full', true]]) {
    await expect(page).toHaveScreenshot('home-ready-' + suffix + '.png', {
      fullPage, animations: 'disabled', caret: 'hide', scale: 'css',
      threshold: 0.1, maxDiffPixels: 0,
    });
  }
}
```

Use the application’s completion signal for late data, charts or background images. For lazy media, scroll through expected sections, verify their content and return to the starting position before capture. Check required fonts and image presence explicitly when those assets are part of the contract.

### playwright.visual.config.mjs

```js
import { defineConfig } from '@playwright/test';
import { config } from './visual.mjs';
export default defineConfig(config);
```

### e2e/visual.spec.mjs

```js
import { test, expect } from '@playwright/test';
import { verifyHome } from '../visual.mjs';

test('homepage ready', async ({ page }) => {
  await verifyHome(page, expect);
});
```

## Verify and review

Use a local or approved independent runner under the [manual Actions policy](../rules/github-actions-manual-only.md). Install the pinned browser in the runner image. Run the full matrix for release verification.

```bash
npx playwright test --config playwright.visual.config.mjs --update-snapshots=none
```

For focused diagnosis append `--grep 'homepage ready' --project=chromium-375x667`. Playwright separates references by project and platform with its default naming. Preserve the command’s exit status and restricted failure artifacts.

- The color threshold controls pixel sensitivity. The zero pixel budget allows no counted differences. Review small changes to text, icons and controls even when the full page looks similar.
- For timing noise, stabilize data and assert readiness. Mask a narrow locator only with a documented reason and separate coverage of its content. A fixed sleep or quiet network cannot establish readiness.
- Inspect the expected, actual and diff images and trace using the [visual inspection loop](visual-inspection-loop.md). AI can suggest a cause. Require explicit review before accepting changes.

## Generate candidates separately

In a disposable candidate checkout use `--update-snapshots=missing` to create absent images. For an intentional redesign, scope the update to the reviewed test and project.

```bash
npx playwright test --config playwright.visual.config.mjs --grep 'homepage ready' --project=chromium-375x667 --update-snapshots=changed
```

Compare the candidate with the approved release. Promote only reviewed files and rerun verification with updates disabled. Confirm a missing reference and a deliberate visible change both fail in a disposable copy.
