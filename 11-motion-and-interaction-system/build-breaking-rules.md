---
name: "11 build-breaking motion rules"
description: "Verify motion preferences, timing, input feedback, route transitions, media, resource loading and browser capability fallbacks."
metadata:
  version: "1.1.0"
  updated: "2026-12-14"
  effort: "high"
  context: "fork"
license: "Rutgers"
compatibility: "Claude Code >=2.0.0, Agent Skills >=1.0.0"
---

# 11 — Motion and interaction release checks

Use the shared `@theme.tools/ui` components and [motion contract](SKILL.md). Apply each relevant test in production output and record the release, route, viewport, browser and observed result. A missing required test is unverified. Run at 375, 390, 768, 1024, 1280 and 1920 CSS pixels with normal and reduced motion. Check essential content with JavaScript disabled.

## Stat blocks

- Render verified final numbers, units and signs in initial HTML. Keep a stable accessible value while an optional decorative counter runs once. Avoid repeated live announcements.
- Use elapsed time from `requestAnimationFrame`, cap the count-up at 1.6 s and restore the final value on cancellation. Check zero, decimals, negative numbers, localized formats and reduced motion.

## Interactive states

Exercise rest, hover, focus-visible and active on real interactive controls. Check keyboard equivalents, selected state, target size and activation. Keep independent controls outside a wrapping link. Do not turn static tiles into extra tab stops.

Check the applicable states across the full set of default, hover, focus-visible, active, selected, disabled, loading, expanded, collapsed, dragging, drop-target, success, warning, error, empty and populated. Offer a single-pointer alternative for dragging and keyboard access.

### Single underline

Use one visible text decoration for inline links, including wrapped lines. Increase thickness or change offset on hover and visible focus. For a short navigation label use the isolated sweep in `10-experience-and-design-system/SKILL.md`. Verify the compiled cascade, high contrast and keyboard focus.

## Desktop click feedback

Keep the native cursor. Never add a trailing pointer or ring. A shared ripple may appear on primary mouse activation with fine input, sufficient width and no motion reduction. Keep it noninteractive and hidden from assistive technology. Remove it on completion, cancellation, preference change or unmount. Check rapid repeated input leaves no residue.

## Image hover

Reserve media dimensions before load. Keep border width, padding and neighboring layout stable. An outline can provide focus without changing layout. Compare the layout box and adjacent content before and after hover. A transformed image’s visual rectangle can change without causing reflow.

## Card hover

Record the first hover and focus against both themes. Verify no unintended flash, cropped focus, displaced content or inaccessible labels. Check image decoding, compositing and underlying surfaces before assigning a cause.

### Required pattern

Keep the shared card surface opaque and change only the intended feedback. The example uses semantic properties from `10-experience-and-design-system/design-tokens.md`.

```css
.action-card {
  display: block;
  background-color: var(--color-bg-card);
  color: var(--color-text);
  border: 1px solid var(--color-control-border);
}
.action-card:is(:hover, :focus-visible) { border-color: var(--color-action); }
@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
  .action-card { transition: transform 160ms ease-out; }
  .action-card:hover { transform: translateY(-2px); }
}
```

## Page transitions

Set the root background before rendering. Exercise direct entry, internal links, back, forward, failed navigation, slow data, scroll restoration and route focus with and without transition support. Inspect frames for unintended flashes. Verify the committed route, title and focus after interruption. For same-document transitions distinguish a skipped animation from an update failure via `updateCallbackDone`.

## Entrances

Use shared native styles for inserted content. Check `@starting-style` after the resting rule at equal specificity, with an actual transition inside the motion opt-in. Keep the resting state visible. Load any additional animation library only for a demonstrated need, and avoid shipping competing entrance systems.

## Browser capability checks

Select enhancements for observable user outcomes. Verify the fallback when support, permission or connectivity is absent. Counting API names in minified JavaScript cannot establish behavior.

### Baseline behavior

- Create or resume [Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices) only after opt-in and user activation. Honor mute. Keep visual status independent of sound.
- Use IntersectionObserver for optional work near the viewport. Reserve visibility tracking for actual visibility measurement. Never delay initial critical media behind an observer.
- Handle [pointer events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events), cancellation, touch scrolling and keyboard activation. Limit pointer-driven transforms to decorative artwork. Disable them on reduced motion or coarse input.

### Product-specific APIs

- For WebGL, test static art when context creation fails, stop work offscreen and dispose resources on unmount.
- Keep typed search available with speech recognition. Obtain permission and disclose remote processing when applicable.
- Treat vibration as optional and provide independent visual feedback. Avoid gamepad-only actions or shortcuts that intercept normal navigation.
- Trigger Web Share on deliberate activation. Handle cancellation separately from failure and provide a readable link when unavailable.
- Keep a working approved checkout when a browser payment sheet is unavailable. Exercise cancellation and duplicate actions in a test environment.

## Timing and rendering

Keep entrance, exit and reveal sequences within 600 ms including delays. Prefer 333 ms for shared choreography. Use at most 80 ms between adjacent items and cap the total. Avoid clipping dynamic content behind fixed maximum heights. Inspect long tasks, layout, paint and frame delivery during interactions.

Apply this to zero-based item indices. Bypass the animation entirely when reduced motion is active. On a live preference change cancel scheduled work and expose the final state immediately. Keep controls usable throughout.

```js
export function entranceTiming(index, reduced) {
  if (reduced) return { duration: 0, delay: 0 };
  const duration = 333;
  return { duration, delay: Math.min(index * 80, 600 - duration) };
}
```

Verify representative field INP at the 75th percentile by device class against the 200 ms threshold and 100 ms house target. Record lab interaction traces separately when field data is unavailable.

## Font loading

- Serve licensed, subset WOFF2 assets. Choose `font-display: swap` for brand text where appropriate and measure fallback rendering. Derive metric overrides from the actual font pair.
- Preload only genuinely critical fonts, matching URL, type and cross-origin mode. Verify one transfer, readable fallback on failure and no overlapping text. The house target for font-related CLS is below 0.05.

## First paint and viewport effects

Ensure content is legible before scripts run. Test blocked JavaScript, failed imports, reduced motion at load and a live preference change. Avoid a global hiding class or timeout that conceals content until initialization. Inspect cold-load frames and layout shifts.

## Image loading

Supply intrinsic dimensions, meaningful alternatives and accurate responsive candidates. Prioritize the measured largest contentful image. Defer offscreen images. Check resource timing and actual selected widths across viewports and display densities.

### Responsive example

For a full-width informative hero, replace paths and alternative text with verified project assets. For React use `srcSet` and `fetchPriority`. Adjust `sizes` for any constrained container.

```html
<img src="/assets/harbor-1280.webp" width="1280" height="720"
     srcset="/assets/harbor-640.webp 640w, /assets/harbor-1280.webp 1280w, /assets/harbor-1920.webp 1920w"
     sizes="100vw" loading="eager" fetchpriority="high"
     alt="Harbor entrance seen from the east pier">
```

## Hero video

- Start with a legible poster and reserved aspect ratio. Include accessible controls, captions and descriptions for meaningful media. Keep purely decorative visuals separate from the controls.
- A decorative preview must work as a still. Use muted, inline video with an appropriate preload hint. Gate playback on motion preference, visibility and user intent. Handle rejected `play()` promises.
- Provide pause or stop for sustained automatic movement. Stop on preference changes and remember manual pauses. Verify poster fallback with blocked playback, failed sources and slow connections. Verify codecs and transfer size on target devices.

## Third-party scripts

Use deferred execution for ordered classic scripts and async for independent scripts. Parser-inserted modules defer by default unless marked async. Respect consent and the deployed content security policy. Verify the core task when external services are delayed or unavailable.

## Critical CSS

Follow `08-deploy-and-runtime-verification/critical-css.md`. Deliver required initial CSS in the head. Verify computed styles before hydration, the real request waterfall, rendering policy and measured LCP. Avoid inline load handlers and arbitrary minimum style sizes.

## View transitions

Use the patterns in [SKILL.md](SKILL.md). Support internal navigation without animation. Confirm both documents opt in for eligible cross-document transitions. Do not require obsolete meta tags or forced snapshots.

### Transition treatments

Match a shared element’s name across snapshots. Keep each name unique within each snapshot. Use shared motion only where it clarifies continuity. Test duplicate names, interrupted navigations, directionality and reduced motion. Never repeat the navigation to retry a failed animation.

## Scroll timelines

Verify the intended timeline, scroll container and animation range. Set `animation-timeline` after the animation shorthand. Check `scroll(root block)` for document progress and `view()` for a subject entering its scrollport. Check long and short pages, nested scrolling, anchor navigation and reduced motion. A decorative progress bar must not intercept input or be mistaken for task progress.

## Component isolation

Start with a component class and the shared layer order. Use [scope limits](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@scope) where they help prevent styling nested content. Test nested instances with and without enhancement.

```css
.story-card__title { line-height: 1.2; }
@scope (.story-card) to (.story-card__body) {
  .story-card__title { text-wrap: balance; }
}
```

## Popovers and anchor positioning

Use native nonmodal popovers for appropriate disclosures. Test light dismissal, keyboard navigation and accessible naming. Enhance positioning with `position-anchor` and `position-area`, checking viewport collision and zoom. Use `showModal()` for modal dialogs and verify focus placement, Escape and return.

## Speculative loading

Limit prefetching or prerendering to approved, safe public destinations. Exclude actions, personalized routes, costly queries and sensitive links. Check request counts, transfer budgets, activation-dependent analytics and ordinary navigation when speculation is disabled. Avoid broad wildcard rules.

## Invoker commands

Use `commandfor` and `command="show-modal"` for a supported dialog trigger. Use `popovertarget` for a native popover toggle. Use a non-submit button. In the shared component provide a functional fallback when invoker commands are unavailable. Check the specific command and target support before wiring a fallback. Test that one activation opens exactly one target and focus returns on dismissal.
