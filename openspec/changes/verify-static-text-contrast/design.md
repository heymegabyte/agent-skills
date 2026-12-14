## Scope and evidence

- Codex owns this change. Preserve the installed dependency-free command. Compare against theme.tools/packages/themes/src/contrast.ts for supported opaque sRGB inputs.
- Use [WCAG relative luminance](https://www.w3.org/TR/WCAG22/#dfn-relative-luminance), [minimum contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [enhanced contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html). Compare before rounding.
- Parse [CSS Color](https://www.w3.org/TR/css-color-4/) sRGB and [composite](https://www.w3.org/TR/compositing-1/) translucent foregrounds over opaque backgrounds.
- Use explicit [font sizes](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/font-size), resolve unambiguous [custom properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties) and respect [important declarations](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/important) within each block.
- [Accessibility testing limits](https://www.w3.org/WAI/test-evaluate/tools/selecting/) require separate rendered evaluation. Static checks cannot establish full conformance.
