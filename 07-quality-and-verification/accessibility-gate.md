---
name: "Accessibility Gate"
version: "2.1.0"
updated: "2026-12-21"
description: "Verify WCAG 2.2 AA with six-width Playwright and axe scans, keyboard and assistive technology journeys, and documented manual findings."
---

# Accessibility Gate

Use [WCAG 2.2 Level AA](https://www.w3.org/TR/WCAG22/) as the engineering floor. Evaluate full pages and complete processes. A person must be able to navigate, sign in, recover from errors and finish the same task with a keyboard or screen reader. Report skipped states and missing evidence explicitly.

## Automated audit

Configure Playwright's `baseURL` for the target release and record the browser, Playwright and axe versions. Use Chromium, Firefox and WebKit projects. The example expects the markup below. Replace the heading with a stable, product-specific readiness signal and localize the locators. If the runner already supplies all six widths, use its projects instead of multiplying the matrix.

```typescript
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function scan(page: Page, state: string) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const summarize = ({ id, nodes }: { id: string, nodes: unknown[] }) =>
    ({ id, count: nodes.length });
  const findings = {
    state,
    engine: result.testEngine.version,
    violations: result.violations.map(summarize),
    incomplete: result.incomplete.map(summarize),
  };
  await test.info().attach('axe-' + state, {
    body: JSON.stringify(findings), contentType: 'application/json',
  });
  expect(result.passes.length, state).toBeGreaterThan(0);
  expect(findings.violations, state).toEqual([]);
}

for (const width of [375, 390, 768, 1024, 1280, 1920]) {
  test('accessibility at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const response = await page.goto('/');
    expect(response?.ok()).toBe(true);
    await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
    await scan(page, 'home');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
  });
}
```

Extend this smoke test through each real journey. Open menus, trigger validation, navigate by keyboard and scan each rendered state with a distinct label. Wait for the state itself. Include loading, empty, denied and recovery states where applicable. Keep sensitive HTML out of reports. Investigate every `incomplete` rule locally, record the affected nodes and manual disposition, and block sign-off while any finding remains unresolved.

Check [Playwright's accessibility guide](https://playwright.dev/docs/accessibility-testing) and the [axe tag table](https://github.com/dequelabs/axe-core/blob/develop/doc/API.md) when updating dependencies. Tags select subsets of rules. A green scan alone cannot demonstrate conformance.

## Focus styling

Use a [two-color indicator](https://www.w3.org/WAI/WCAG22/Techniques/css/C40). Leave native focus intact outside these styles. Reserve space for the ring in clipped containers and test against adjacent colors in every theme. In forced colors, shadows can disappear.

```css
.skip-link {
  position: fixed;
  inset-inline-start: 1rem;
  inset-block-start: 1rem;
  transform: translateY(calc(-100% - 2rem));
  padding: 0.75rem 1rem;
  background: #00e5ff;
  color: #060610;
  z-index: 10000;
}
.skip-link:focus { transform: none; }
:focus-visible {
  outline: 2px solid #060610;
  outline-offset: 2px;
  box-shadow: 0 0 0 2px #f0f0f5;
}
@media (forced-colors: active) {
  :focus-visible { outline-color: Highlight; }
}
```

## HTML requirements

Use the page's actual language. Make the [skip link](https://www.w3.org/WAI/WCAG22/Techniques/general/G1) the first focusable control. A negative tabindex lets the destination receive focus without adding a Tab stop.

```html
<!doctype html>
<html lang="en">
<head><title>Projects | Studio</title></head>
<body>
  <a href="#main" class="skip-link">Skip to content</a>
  <header><nav aria-label="Main"><a href="/">Home</a></nav></header>
  <main id="main" tabindex="-1">
    <h1>Projects</h1>
    <label for="project">Project name</label>
    <input id="project" maxlength="50" aria-describedby="hint">
    <p id="hint">Use up to 50 characters.</p>
  </main>
  <footer>Studio</footer>
</body>
</html>
```

## Keyboard navigation test

- Complete each primary task with Tab, Shift+Tab, Enter, Space and widget-specific keys. Verify logical focus order, visible focus, bypass of repeated navigation and recovery after a route or DOM change.
- For a [modal dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), verify an accessible name, initial focus inside, inert background and Tab wrapping in both directions. Test Escape and a visible close control. Restore focus to the trigger or a logical successor if it disappeared.
- Repeat with banners, sticky bars and virtual keyboards present. Check the actual focused pixels and scroll behavior. An in-viewport assertion cannot detect an overlay.

## Reduced motion

Provide a static, functional path under reduced motion. For a hero video with a poster, add this test to the same suite and adapt the locator to the product.

```typescript
test('hero stays paused under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const hero = page.locator('video[data-hero]');
  await expect(hero).toBeVisible();
  await expect(hero).toHaveJSProperty('paused', true);
  await expect(hero).toHaveAttribute('poster', /\S+/);
});
```

Also test preference changes after startup, navigation, scroll reveals, canvas and view transitions. Compare with normal mode to catch a permanently broken animation. A single animation count misses video and canvas. For nonessential automatic motion lasting over five seconds alongside other content, provide pause, stop or hide. Apply [2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) separately to auto-updates, which have no five-second threshold. Avoid flashing effects.

## Screen reader checklist

- Record browser, OS and assistive technology versions. Test representative journeys with VoiceOver/Safari and NVDA/Firefox. Check titles, language, landmarks, heading order, frame titles and link purpose.
- Verify the name, role, state and value of each control. Include the visible label in its accessible name. Give icon-only buttons a name. Use a stable label with `aria-pressed` for [toggle buttons](https://www.w3.org/WAI/ARIA/apg/patterns/button/).
- Associate field-specific [errors](https://www.w3.org/WAI/tutorials/forms/notifications/) with their controls and explain corrections. Test error focus and recovery. Use `role="status"` for relevant nonurgent updates without moving focus. Avoid duplicate announcements.
- Follow the [image decision tree](https://www.w3.org/WAI/tutorials/images/decision-tree/). Use empty alt for decorative images, name the action for image-only controls and explain complex graphics in surrounding text. Never hide a focusable subtree from assistive technology.

## WCAG 2.2 additions

The [nine additions](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) include two A, four AA and three AAA criteria. The AA gate includes all applicable A and AA requirements, including those inherited from earlier versions.

| Level | Criterion | What to verify |
| --- | --- | --- |
| A | 3.2.6 Consistent Help | Repeated help mechanisms keep their relative order across related pages unless the user changes it. |
| A | 3.3.7 Redundant Entry | Reuse information within the same process or offer selection. Exceptions cover essential re-entry, security and invalidated information. |
| AA | 2.4.11 Focus Not Obscured (Minimum) | Author-created content never completely conceals a newly focused control. |
| AA | 2.5.7 Dragging Movements | Offer a single-pointer path without dragging unless essential or handled by an unmodified user agent. Test keyboard access separately. |
| AA | 2.5.8 Target Size (Minimum) | Fit a 24 × 24 CSS pixel square within the target or document a [permitted exception](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), including spacing. |
| AA | 3.3.8 Accessible Authentication (Minimum) | For each cognitive test, check an alternative, assistance, object recognition or identification of the user's own non-text content. Test paste, password managers and verification codes. |
| AAA | 2.4.12 Focus Not Obscured (Enhanced) | Keep the whole focused component visible. |
| AAA | 2.4.13 Focus Appearance | Check the area equivalent to a 2 CSS pixel perimeter and a 3:1 change of contrast at the same pixels, subject to [exceptions](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html). |
| AAA | 3.3.9 Accessible Authentication (Enhanced) | Require an alternative or assistance for cognitive tests. The two recognition exceptions no longer apply. |

## Deploy checklist

- Check [contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) at 4.5:1 for normal text and 3:1 for large text. Check required component cues and meaningful graphics at 3:1 against adjacent colors. Use additional cues beyond color.
- Verify text resizing to 200% and reflow at 320 CSS pixels wide for vertical pages, including dialogs. Document exceptions for genuinely two-dimensional content. Check text spacing overrides, forced colors and narrow landscape layouts.
- Run the automated and manual checks above. Capture the release, route, state, width, inputs, expected and observed behavior, criterion and evidence in the [review worksheet](wcag-2-2-2026.md). Retest fixes and preserve a regression case.

- Confirm the skip link reaches the expected content after client-side navigation as well as a full load. Recheck after responsive menus close.

## ADA and standards landscape

Use the [worksheet](wcag-2-2-2026.md) to check legal scope and dates against official sources. Keep WCAG 3 draft work separate from release requirements.
