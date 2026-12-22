---
last_reviewed: 2026-06-29
superseded_by: null
name: "cinematic-ui-patterns"
priority: 3
pack: "design"
triggers:
  - "cinematic"
  - "rolling counter"
  - "stat"
  - "appReveal"
paths:
  - "org:website_build"
---

# Cinematic UI Patterns

Compose React 19 and Vite surfaces from `@theme.tools/ui`. Check published exports before using a counter, reveal, comparison or trust strip.
Keep meaningful content visible in server HTML and match it on first client render.

## Numeric counters

- Render the final localized value and unit using `Intl.NumberFormat` with matching locale and options on server and client.
- Use tabular numerals and reserve the final width. Keep one accessible final value and hide decorative intermediate frames from assistive technology.
- Animate eligible statistics once when visible. Never animate exact balances, security codes or rapidly changing operational readings.
- Cancel animation frames and disconnect observers in effect cleanup. On value changes or reduced motion, display the new final value immediately.

## Reveal behavior

- Under `prefers-reduced-motion: no-preference`, allow a 0.333s fade and rise of up to 16px for noncritical elements.
- Keep the primary heading, LCP asset and focused controls visible. Missing observers or failed scripts leave the final state intact.
- Animate a stable container once. Never hide each result on a live filter update. Test rapid typing and an empty-to-populated transition.

## Before and after comparison

- Start with two captioned images and a description of the change. Preserve both when enhanced interaction fails.
- Prefer a labeled native range input with minimum 0, maximum 100 and initial value 50. Explain which image is revealed as the value increases.
- Verify arrows, Home and End, visible focus and spoken values. Keep the divider aligned with the actual range value.

## Pointer and keyboard acceptance

- Provide buttons to show either image with a click or tap. Keep both controls keyboard operable and announce the selected state.
- For horizontal dragging preserve vertical scrolling and pinch zoom with `touch-action: pan-y pinch-zoom`. Handle pointer cancellation.
- Compare touch, mouse, keyboard and assistive input at narrow widths and zoom. Verify trust strips link to real evidence.
