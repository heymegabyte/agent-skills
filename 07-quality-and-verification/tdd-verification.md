---
name: "TDD Verification"
version: "2.0.0"
updated: "2026-12-21"
description: "Verify synthetic user journeys through positive outcomes, failure controls and release-specific evidence."
---

# TDD Verification (Test User Simulation)

## The test user

Start at the homepage with an isolated synthetic user. Bind the test to the intended release and tenant. Use separate data per worker. Disable real notifications, payments and fulfillment for write tests. Require evidence for each relevant journey, including denied and recovery states.

## Example journey

Configure Playwright with the approved fixture origin. The example expects the skip link first and a Projects link second. Adapt the expected sequence to the actual page.

```typescript
import { test, expect } from '@playwright/test';

test('keyboard navigation opens Projects', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', () => errors.push('pageerror'));
  page.on('console', message => {
    if (message.type() === 'error') errors.push('console');
  });
  const response = await page.goto('/');
  expect(response?.ok()).toBe(true);
  await expect(page.getByRole('main')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Projects', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(new URL('/projects', response!.url()).href);
  await expect(page.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
```

## Journey checks

1. Verify the expected homepage title, landmarks and primary action. Attach error listeners before loading.
2. Require the expected links. Resolve URLs against the document base and check approved destinations. Never send authenticated probes to arbitrary links.
3. Scroll lazy images into view. Await successful decoding and check accessible alternatives. Assert that required assets exist.
4. Submit only to the isolated test handler. Use [Turnstile test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) on both client and server there. Assert a receipt and exactly one stored result. A missing form or unsolved challenge leaves the test incomplete.
5. Check all six widths, reflow, zoom and keyboard overlays. Investigate unintended horizontal overflow.
6. Reach and activate the intended control. Verify focus after the route change. Follow the [accessibility gate](accessibility-gate.md).
7. Verify canonical metadata, public structured data and social assets against visible content.
8. Record performance under defined network and device conditions. Separate navigation timing from rendering and interaction metrics.
9. Inspect rendered copy using [placeholder checks](slop-detection.md). Verify translated and error states.
10. Request a safe missing path. Verify HTTP 404, a useful explanation and working navigation home.

## Completion and assumptions

- Reproduce failures, fix the cause and rerun affected checks. Keep negative controls that fail for missing outcomes. Inspect captures of required states.
- Respect release gates and verify the running revision separately. Missing journeys cannot be counted as passed.
- Document reversible defaults from repository evidence. Never infer billing, identity, access or publication authority from a domain. Continue independent checks while unresolved decisions remain open.
