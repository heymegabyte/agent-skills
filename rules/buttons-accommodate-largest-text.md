---
last_reviewed: 2026-09-26
superseded_by: null
name: "buttons-accommodate-largest-text"
priority: 2
pack: "frontend"
paths: ["stack:react-vite", "stack:react-next", "stack:astro", "stack:angular-nx", "concern:website-build", "**/*.tsx", "**/*.component.ts", "**/*.html", "**/*.vue", "**/*.svelte"]
triggers:
  - "button"
  - "loading state"
  - "label toggle"
  - "refreshing"
  - "spinner"
  - "disabled button"
---

# Buttons Accommodate the Largest Text (No Resize on Label Change)

- Reserve space for every rendered state before the first interaction. Keep the control and its neighbors stable while its label changes.
- Apply this to buttons, tabs, chips and menu items with changing text, icons, counts or loading indicators.

## The rule

- Compare actual labels in each supported locale, font, weight and text size. A shorter translation can occupy more space.
- The [ch unit](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length) uses the zero glyph in horizontal text. A character count alone cannot predict rendered width.
- A minimum width helps only if it covers the widest rendered state. Include padding, borders, icon slots and gaps.

## Techniques (prefer top-down)

- For a finite set of labels, put the spans in one grid cell. Keep every state in layout so the widest and tallest rendered states reserve space.
- Give only the current label a visible, accessible presence. Set inactive spans to `aria-hidden="true"` and hide them visually. Use plain text spans without focusable descendants.
- In the shared component, apply the following pattern to the button and its direct label spans. Reserve a separate stable slot for optional icons.

```css
.state-button {
  display: inline-grid;
  grid-template-columns: minmax(0, 1fr);
  box-sizing: border-box;
  min-inline-size: 0;
  max-inline-size: 100%;
  white-space: normal;
  vertical-align: top;
}
.state-button > .label {
  grid-area: 1 / 1;
  min-inline-size: 0;
  align-self: center;
  overflow-wrap: anywhere;
}
.state-button > .label[aria-hidden="true"] {
  visibility: hidden;
}
```

- Switch the label visibility and accessibility state together. The active text should supply the [accessible name](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html).
- For unbounded values, use a stable action label and display the changing value in a separate region with room to wrap.
- Allow [reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) at narrow widths. A control may grow taller when space changes. Reserve the wrapped height across states at each width.

## Verify

- Wait for `document.fonts.ready`. At each viewport and locale, compare `getBoundingClientRect()` dimensions and neighboring positions before and after every transition.
- Include a proportional font, a long translation, increased text size and a 320 CSS pixel viewport. Check for clipping, overlap and horizontal overflow.
- Query the button by role and exact visible name in each state. Verify that inactive labels and decorative icons contribute no extra words.

## Reference incident (projectsites.dev, 2026-09-26)

- The admin analytics refresh button grew when loading because its 110px minimum covered only the shorter state.
- That project used a centered span with a character-based minimum. Verify the rendered result independently for each consumer.
- Related rules include `[[gorgeous-by-default]]`, `[[embarrassingly-easy-to-use]]`, `[[text-contrast]]` and `[[code-style]]`.
