---
last_reviewed: 2026-06-29
superseded_by: null
name: "gorgeous-by-default"
priority: 2
pack: "design"
triggers:
  - "pill"
  - "0.333s"
  - "gorgeous"
paths:
  - "org:website_build"
---

# Gorgeous By Default

Use `@theme.tools/ui` across marketing, account, dashboard and admin surfaces. Check the rendered result with realistic content.

## Web platform capabilities

- Choose platform enhancements for a specific user need. Feature-detect them and test the fallback.
- Prefer native popovers for non-modal overlays. Use a modal dialog when background interaction must be blocked.
- Test container queries, text wrapping and OKLCH token fallbacks at narrow widths and high zoom.

## Pills and grouped values

- Present discrete roles, tags, locales, filters and states as individual pills in a named wrapping list. Preserve prose and tabular relationships.
- Use stable identifiers, readable labels, rounded edges and contrast-safe token pairs. State names remain visible without color.
- Provide an explicit empty state. Use links for destinations and named buttons for actions such as “Remove Spanish filter”.
- Keep informational badges out of the tab order. After removal, move focus to a logical neighbor or the filter control.

## Interactive controls

- Default to `0.333s` for nonessential transitions. Give immediate activation feedback and a visible `:focus-visible` outline with at least 3:1 contrast.
- Use `:focus-within` to highlight grouped controls while retaining the focused child's indicator. Test forced colors and keyboard traversal.
- Follow the [canonical logo registry](dogfood-theme-tools-main-and-logo-registry.md). Leave transparent logos unboxed and set menu item weight to 700.

## Widgets and overlays

- Default to visible content. Under `prefers-reduced-motion: no-preference`, introduce new panels with a subtle 8–16px rise and fade.
- Keep focus, errors and essential content visible throughout. Skip decorative movement when reduced motion is requested.
- Animate a new panel once. Preserve component identity through search, filter and chat updates to prevent flicker.

## Layout traps

- Check stacking contexts, clipping and hit testing against floating controls. Prefer the native top layer before introducing a portal.
- Put a kicker or subtitle intended for its own line in a block. Check wrapped headings with translated text.
- Give a curved SVG divider an opaque background matching the departing section and a fill matching the incoming section.

## Beautify-10x loop + modifier matrix

- Target ten focused review passes and a 9.5/10 visual score. Compare a challenger against the current design on clarity, hierarchy and interaction.
- Capture comparable screenshots before and after each change. Keep measurable improvements and stop at a documented plateau. Preserve release gates.
- In `.claude/modifier-matrix.json`, track `beautifyPasses`, measured `aiVisionScore`, `density`, `lastVisit` and `next`. Never invent missing scores.

## Per-widget review

Run CREATE → RENDER → EXPERIENCE → CRITIQUE → MODIFY → COMPARE across applicable states. Record why any excluded state cannot occur.

- default, hover, focus-visible, active, selected, disabled, loading, expanded
- collapsed, dragging, drop-target, success, warning, error, empty, populated

Test sparse, typical and extreme data at all six breakpoints. Route reusable fixes to the owning `theme.tools` change.
