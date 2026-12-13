# Cinematic design

Use cinematic depth to clarify the primary subject and action. Keep task-heavy views quiet. The following examples assume the shared properties in [design-tokens.md](design-tokens.md).

## Edge-safe gutters

Use separate physical insets for asymmetric cutouts in both writing directions. Check safe-area rendering on actual devices in portrait and landscape. Browser emulation alone cannot establish cutout coverage.

```css
:root { --edge: clamp(1.125rem, 3vw, 1.75rem); }
.container {
  box-sizing: border-box;
  inline-size: 100%;
  max-inline-size: 87.5rem;
  margin-inline: auto;
  padding-inline: var(--edge);
  padding-left: max(var(--edge), env(safe-area-inset-left, 0px));
  padding-right: max(var(--edge), env(safe-area-inset-right, 0px));
}
```

## Overflow containment

Fix the source of horizontal overflow. Size grid tracks with `minmax(0, 1fr)` where appropriate, let flex children shrink and wrap long labels. Give genuinely two-dimensional tables their own labeled scroll region. Never hide page overflow to pass a width check.

```css
.hero, .hero-content { min-inline-size: 0; overflow-wrap: anywhere; }
.hero img, .hero video { max-inline-size: 100%; block-size: auto; }
```

## Cinematic layers

Keep the artwork inside a local stacking context behind content. Use an empty, nonfocusable `.hero-art` element marked `aria-hidden="true"` beside `.hero-content`. Clip only the art wrapper. A pointer-transparent layer can still contain focusable controls, so keep interactive children in the content layer.

```css
.hero { position: relative; isolation: isolate; }
.hero-art {
  position: absolute;
  inset: 0;
  overflow: hidden;
  overflow: clip;
  pointer-events: none;
}
.hero-content { position: relative; z-index: 1; }
```

### Aurora bloom

Use a static accent behind the subject. If an entrance supports the story, fade it once. Check contrast over the brightest point, including the transition.

```css
.hero-art::before {
  content: "";
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at 20% 25%, rgb(80 170 227 / 14%), transparent 60%),
              radial-gradient(ellipse at 80% 75%, rgb(0 229 255 / 10%), transparent 55%);
}
@media (prefers-reduced-motion: no-preference) {
  .hero-art::before { animation: aurora-in 333ms ease-out; }
}
@keyframes aurora-in { from { opacity: 0.5; } to { opacity: 1; } }
```

### Vignette

Darken the image edges locally. Do not lay a fixed tint over controls or reading surfaces. Recheck the rendered image and text in both themes.

```css
.hero-art::after {
  content: "";
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse, transparent 55%, rgb(6 6 16 / 30%));
}
```

### Spotlight

Use a fixed light source in the composition. For fine pointers, an optional hover or focus highlight can reinforce a card’s boundary. Keep the native cursor and avoid page-wide pointer tracking. Touch and keyboard interaction must remain complete without the effect.

### Letterbox framing

Use `aspect-ratio: 239 / 100` on dedicated widescreen artwork when appropriate. Reserve space and inspect cropping around faces and logos. Keep headings and controls outside that fixed ratio. Use artwork gradients for edge shading. Fixed-height bars do not enforce an aspect ratio.

### Color grading

Grade the asset before export, or apply effects to a bounded decorative layer only. A filter on the body can change the containing block of fixed descendants and alter every text color. Verify fixed menus and dialogs after scrolling.

### Selection and focus

Use solid paired colors. Check focus around controls with different backgrounds and adjust the ring or add separation where the surrounding contrast requires it. Let forced-color mode choose the system palette.

```css
@media (forced-colors: none) {
  ::selection { background: var(--color-action); color: var(--color-on-action); }
}
:focus-visible { outline: 3px solid var(--color-focus); outline-offset: 2px; }
@media (forced-colors: active) {
  .hero-art { display: none; }
  :focus-visible { outline-color: Highlight; }
}
```

## Creative details

For a premium campaign choose at least three complementary details from the following groups. Static details count. Keep a deliberate hierarchy.

- Typography can use a legible drop cap, a chapter divider, a short signature or a tested clipped gradient with a solid fallback. Avoid moving text behind a reading task.
- Artwork can use a poster border, section glow or image fade. Keep enough contrast over every crop and preserve recognizable subject detail.
- Interactions can use a short button highlight, restrained tilt on decorative art or one supported scroll effect. Never delay the action or obscure focus.
- Navigation can use a short view transition. Preserve native scrollbars, keyboard shortcuts and cursors. Avoid hidden key sequences and blinking decorations.

## Reduced motion

Keep the static composition intact. Enable decorative animation only with no preference. Stop scripted effects immediately when the preference changes. Provide visible pause or stop controls for extended automatic movement and respect a manual pause on return.

## Mobile and coarse input

Allow natural content height. Remove tilt and pointer effects on coarse input. Reduce decorative layers before sacrificing text or controls. Verify landscape, zoom, long translations and short viewport heights. Test forced colors separately.

## Browser gate

Place the following test in the consuming app’s suite with a configured Playwright base URL. Use a route containing a shared `.container` and `.hero-art`. Add screenshots and keyboard traversal for the actual shell, including long labels, sticky headers, dialogs and horizontal tables.

```typescript
import { expect, test } from '@playwright/test';

for (const width of [320, 375, 390, 768, 1024, 1280, 1920]) {
  test('cinematic layout at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('.hero-art').first()).toBeAttached();
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const shell = page.locator('.container');
    await expect(shell.first()).toBeVisible();
    const minimum = await shell.evaluateAll((nodes) => Math.min(...nodes.flatMap((node) => {
      const style = getComputedStyle(node);
      return [parseFloat(style.paddingLeft), parseFloat(style.paddingRight)];
    })));
    expect(minimum).toBeGreaterThanOrEqual(16);
    const overflow = await page.evaluate(() =>
      Math.max(document.body.scrollWidth, document.documentElement.scrollWidth) -
        document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await expect(page.locator('.hero-art').first()).toHaveCSS('pointer-events', 'none');
    const effect = await page.locator('.hero-art').first().evaluate((node) =>
      getComputedStyle(node, '::before').animationName);
    expect(effect).toBe('none');
  });
}
```

## Shared implementation

Use the existing theme.tools catalog. Shared components belong in `@theme-tools/ui` and tokens in `@theme-tools/themes`. Verify exported paths against the installed package. Keep content and composition in the consumer. Never import a proposed file path before it exists.
