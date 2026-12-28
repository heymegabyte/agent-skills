---
name: "Adversarial Testing"
description: "Exercise isolated navigation, resize, offline, input and service failures with positive recovery assertions."
updated: "2026-12-21"
---

# Adversarial Testing

## Navigation and layout

Use a disposable local application with a synthetic tenant, fixed data and disabled delivery. Adapt these accessible names to its contract. Install listeners before navigation and keep private error text out of shared artifacts.

```typescript
import { test, expect } from '@playwright/test';

test('navigation survives rapid viewport changes', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', message => {
    if (message.type() === 'error') errors.push('console');
  });
  page.on('pageerror', () => errors.push('pageerror'));
  await page.goto('/');
  for (const width of [375, 1920, 768, 320, 1280, 414]) {
    await page.setViewportSize({ width, height: 800 });
  }
  await page.getByRole('link', { name: 'Projects', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
```

Exercise repeated navigation on known safe routes. Verify the expected destination, history and focus after each transition. Check intermediate widths separately with zoom, missing images and blocked storage.

## Offline and interrupted journeys

- In a fresh context, set offline mode after initial readiness. Trigger a known uncached read and verify the expected offline message or cached result. Restore networking in `finally` and assert recovery.
- Verify required fields exist before testing Unicode, long strings and invalid input. Check exact stored values or expected validation and confirm neighboring fields stay unchanged.
- Submit a synthetic form once. Verify a receipt, navigate back and forward and check the stored count remains one. Reconcile missing receipts before retrying.

## Service failures

- Register routes before navigation. Intercept only the intended request. Block service workers for interception tests and run their real behavior separately.
- Use a fixed delay above the timeout, one known failed request and a successful retry. Assert interception counts, loading, actionable error, retry and restored content.
- Block the sandbox payment script and verify the unavailable state, disabled payment action and zero charge attempts. Keep real payment credentials out of the fixture.
- A synthetic HTTP error tests client behavior. For D1, use disposable local bindings with remote access disabled. Force a known constraint failure in a batch and verify rollback by reading the affected rows. Confirm a valid batch still succeeds.
