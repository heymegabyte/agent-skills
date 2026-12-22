---
name: "Stagehand AI Testing"
version: "3.0.0"
updated: "2026-12-21"
description: "Choose Playwright assertions or Stagehand v3 discovery for UI tests. Verify action outcomes in the original context and preserve evidence when recovery is unsafe."
---

# Stagehand AI testing

## Choose the evidence

- Use [Playwright locators](https://playwright.dev/docs/locators) for known flows. Prefer role and accessible name, label, or an explicit test ID contract.
- Use [Stagehand discovery](https://docs.stagehand.dev/v3/basics/observe) in a configured, authorized session to investigate unfamiliar layouts. A candidate action describes a possible interaction.
- Check appearance using the [visual inspection loop](visual-inspection-loop.md). Pair browser measurements with screenshots and independent review.
- Inspect the accessibility tree, run axe, and perform [manual checks](https://playwright.dev/docs/accessibility-testing) for keyboard use, focus order and assistive technology behavior.

## Keep assertions deterministic

Start from a known empty cart in a synthetic tenant with one fixture product. The expected result must distinguish an unchanged page from success.

```typescript
import { expect, test } from '@playwright/test';

test('adds one fixture product to an empty cart', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Shop', exact: true }).click();
  const count = page.getByTestId('cart-count');
  await expect(count).toHaveText('0');
  await page.getByRole('button', { name: 'Add fixture mug', exact: true }).click();
  await expect(count).toHaveText('1');
  await page.reload();
  await expect(page.getByTestId('cart-item-name')).toHaveText('Fixture mug');
  await expect(page.getByTestId('cart-item-quantity')).toHaveText('1');
  await expect(count).toHaveText('1');
});
```

- Adapt fixture, accessible names and persistence assertions to the product contract. Verify the selected item and quantity in the cart.
- Retain sanitized traces of failed synthetic runs only. Check whether the action already took effect before attempting recovery. A new page at the same URL can lose the original state.
- Preserve the failed run. Fix the product or locator, then repeat the original assertion with fresh data. Keep a negative control that fails when the expected state is missing.

## Stagehand v3 workflow

1. Check the installed SDK version and active browser context. Local browser execution can still involve remote model calls. Follow the [provider policy](../rules/agent-provider-policy.md) and use synthetic data.
2. Use `await stagehand.observe("Find the product details link")` to discover possible actions on the current page. Validate the target, action and page state. Stop on ambiguity.
3. For a permitted read-only navigation, pass the validated action to [act](https://docs.stagehand.dev/v3/basics/act). Inspect the returned success flag and verify the resulting destination and content.
4. For [extract](https://docs.stagehand.dev/v3/basics/extract), pass a schema and compare returned values with known fixture data. A valid shape alone cannot establish correctness.
5. Discard observations after navigation or re-render. Close only resources created by this test in a `finally` block. See [form fallback](stagehand-ai-fallback.md) for sensitive fields.

## Repair and repeat

- The Playwright [planner, generator and healer](https://playwright.dev/docs/test-agents) can propose test plans, implementations and fixes. Review changes for weaker assertions, hidden skips and changed preconditions.
- Keep generated tests reproducible without a model where possible. Record the tested release, browser, viewport, trace and fixture identity.
- Distinguish unavailable external review from a passing result. Record actual calls, elapsed time and billed usage when available. Keep unknown costs explicit.
