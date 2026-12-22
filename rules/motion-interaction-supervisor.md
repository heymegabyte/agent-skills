---
last_reviewed: 2026-06-29
superseded_by: null
name: "motion-interaction-supervisor"
priority: 3
pack: "design"
triggers:
  - "motion"
  - "animation"
paths:
  - "org:website_build"
---

# Motion + Interaction Supervisor

Use this rule for animation, carousels, drag ordering, calendars and popovers. Prefer the existing `@theme.tools/ui` behavior.

## Tooling + when to use

- Start with CSS and shared Motion components. Consider Theatre.js for authored timelines, Rive for state machines or Lottie for approved sequences.
- Use Embla for justified carousels and FullCalendar for scheduling. Check the actual installed package and license.
- Lazy-load costly optional modules with React.lazy and Suspense. Preserve stable layout, working fallback controls and a recoverable error state.

## Motion

- Keep the base state visible. Under `prefers-reduced-motion: reduce`, skip decorative travel, parallax, autoplay and animated counters.
- Default to 0.333s for nonessential transitions. Keep focus and activation immediate. Favor transform and opacity and measure INP ≤200ms.
- Stop timers, observers and animation frames on unmount or preference change.

## Reordering

- Pair drag sorting with keyboard controls and a single-pointer alternative such as Move up and Move down buttons.
- Preserve focus on the moved item, announce the resulting position and restore order on cancellation or failed persistence.

## Rotating and floating content

- Prefer user-controlled slides. Provide a stop control for automatic rotation and stop on focus or hover. Require explicit restart after focus.
- Ensure hidden slides do not contain reachable controls. Test labels, next and previous actions, and keyboard focus after navigation.
- Make tooltips dismissible, hoverable and persistent while needed. Use a disclosure or dialog for interactive content.
