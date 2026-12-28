---
last_reviewed: 2026-12-21
superseded_by: null
name: "text-contrast"
priority: 2
pack: "design"
triggers:
  - "contrast"
  - "wcag"
  - "color"
paths:
  - "org:website_build"
---

# Text Contrast on Backgrounds

Verify readable text and visible controls across themes, changing imagery and interaction states before shipping.

## Acceptance criteria

- Measure text against its rendered background in every supported theme and state, including runtime palettes.
- [WCAG 2.2 AA](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) requires 4.5:1 for ordinary text and 3:1 for large text. Never round a failing result up.
- Large text starts at 18 pt (24 CSS px) or 14 pt bold (about 18.67 CSS px), with equivalent sizes for CJK. Device pixel ratio does not set these thresholds.
- Use 4.5:1 for step numbers, counters and meaningful oversized numerals as a stricter local target. Document genuine decorative exceptions.
- Check 3:1 against adjacent colors for essential control boundaries, states and graphical information under [SC 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).
- Pair color-coded status with a label or another meaningful cue. Keep a focus outline visible when forced colors suppress shadows.

## Themed components

- Keep text, placeholders, borders and surfaces theme-aware. Reject fixed white or black utilities on variable surfaces during static validation.
- Replace `text-white` with `text-text`, translucent text with `text-text-muted` or `text-text-subtle`, and `placeholder-white/30` with `placeholder-text-subtle`.
- Use `bg-surface` and `border-border` on corresponding surfaces. Verify every token pair, including form fields and muted labels.
- Allow `contrast-dark-ok` only on a verified fixed dark surface with a matching foreground. A theme-dependent `bg-primary` cannot establish that exception.
- The ProjectSites contact form incident involved fixed white utilities on cream. Check shared cards, search, breadcrumbs and buttons too. See [[logo-contrast]].

## Runtime accent tokens

- Keep the source accent for decorative use. Route reading text and small HUD digits through separate ink tokens.
- Start with a verified pair. Scope these example tokens together on each themed container.

```css
:root,
[data-theme="dark"] {
  --bg: #060610;
  --ink: #f4f4ff;
  --accent: #00e5ff;
}

[data-theme="light"] {
  --bg: #f4f4ff;
  --ink: #060610;
  --accent: #005469;
}

:root,
[data-theme] {
  --ink-accent: var(--ink);
  --ink-accent-neon: var(--ink);
  --ink-album-accent: var(--ink);
  --ink-album-accent-neon: var(--ink);
}
```

- Test `color-mix(in oklch, var(--accent) 70%, var(--ink) 30%)` as a candidate. Black mixed with the example light ink yields about 1.44:1 on the dark canvas in Chromium.
- For HUD and album accents, check the final rendered result after gamut mapping and alpha compositing. OKLCH lightness alone cannot certify contrast.
- Guard advanced color syntax with [@supports](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@supports) on a real color property. Retain the base ink if unsupported.
- Recompute on theme, surface or palette changes. Reject invalid inputs. Apply a candidate only to the verified pair and clear stale overrides when switching.
- If the candidate fails, mix in more ink and retest or restore the verified ink. Preserve the accent in decoration without sacrificing essential cues.

## Floating text on images, canvas and video

Use a solid backing when the underlying pixels vary. A translucent gradient, shadow, blur or blend mode alone cannot guarantee contrast.

```css
.text-bg,
[data-text-floating] {
  display: inline;
  padding: 3px 8px;
  border-radius: 6px;
  background: #060610;
  color: #f4f4ff;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
}

.text-bg--light,
[data-text-floating="light"] {
  background: #f4f4ff;
  color: #060610;
}
```

- Use `.text-bg.text-bg--light` for the light variant. Both pairs measure about 18.47:1 before ancestor effects.
- Wrap text in an inline span so cloned decorations follow each line. Check wrapping, zoom, padding and line height for clipping or overlap.
- Apply to hero titles, lyrics, counters and badges on changing imagery. An existing opaque panel with a verified pair already supplies backing.
- Check ancestor opacity, filters, gradients, pseudo-elements and blending. If the background remains unknown, move the text onto an independent solid panel.

## Release checks

1. Scan for fixed colors, raw accents and runtime `setProperty` updates, including user-selected and extracted palettes.
2. Test every supported breakpoint, light and dark themes, forced colors, and focus, hover, selected, placeholder, validation and error states.
3. Run axe with Playwright and inspect incomplete results. Record route, selector, state, screenshot, foreground, effective backdrop and measured ratio.
4. Review gradients, images, canvas, overlays and transparent ancestors manually. Computed foreground and background properties alone can miss compositing.
5. Include tooltips, code highlighting, chat, field labels, sidebars, status indicators, toasts, answer cards, footers and transport controls.
6. Block release for confirmed violations. Resolve unmeasured cases before claiming coverage. Retest after fixes even when Lighthouse passes. See [[quality-metrics]].
