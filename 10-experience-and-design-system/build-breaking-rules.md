---
name: "10 build-breaking experience+design rules"
description: "Verify shared UI navigation, listings, gallery behavior, accessibility, responsive layout and progressive CSS in release builds."
metadata:
  version: "2.0.0"
  updated: "2026-12-14"
  effort: "high"
  context: "fork"
license: "Rutgers"
compatibility: "Claude Code >=2.0.0, Agent Skills >=1.0.0"
---

# 10 — Experience and design release checks

Use the established React 19, Vite, TanStack Router and Tailwind v4 shell. Resolve shared `@theme.tools/ui` exports as described in [SKILL.md](SKILL.md). Apply [design tokens](design-tokens.md) to shared components.

- Record release, route, fixture, browser, input, theme, expected outcome and observed evidence. A missing check remains unverified.
- Run the project’s Playwright journeys at 375, 390, 768, 1024, 1280 and 1920 CSS pixels. Add narrow reflow and ultrawide checks below.
- Exercise applicable states with keyboard, touch and pointer. Verify focus and accessible names alongside screenshots. Repeat with reduced motion and forced colors.

## Clickable cards and detail links

- Use an anchor with a real `href` for a single destination. Keep other links, buttons and focusable elements outside it. Use a button for an action.
- For multiple actions link the title. Give each secondary action an independent target. Verify keyboard order, new-tab behavior and selectable text.
- Map publication, paper and case-study records to verified `deeplink_url` values. Compare the resolved title and author with the source. Reject placeholders.
- Link institutions separately. Check DOI, publisher or archive destinations. Label downloads only where the user receives the promised file.

## Interactive outcomes

- Test the named action against seeded data. Tabs must reveal their associated panels. Pagination and Load more must show the correct IDs without omissions or duplicates.
- Cover repeat activation, empty data, delayed responses, failure and retry. Use retrying assertions for the expected result. An unrelated DOM change proves nothing.
- Report which state, focus target, URL or visible data disagreed. An already active tab can legitimately preserve the same state.

## Blog, news and portfolio listings

- For multi-entry listings derive categories and tags from the complete corpus. Offer labeled search and date sorting. Offer popularity only with a genuine metric.
- Filter locally for a complete small corpus. For paginated data apply identical semantics across the entire dataset before slicing pages. Ignore stale responses.
- Validate `category`, `tag`, `q`, `sort` and page through the router schema. Use the same defaults during server rendering and hydration.
- Match title, excerpt and tags case-insensitively. Combine category, search and tag constraints. Document whether multiple selected tags mean any or all.
- Debounce typing around 150 ms, replace transient history entries and reset pagination on filter changes. Preserve unrelated query fields and fragments.
- Verify exact ordered IDs, stable tie breaks, selected chips and a polite count. Include all-match, zero-match, encoded query, invalid sort and repeated URL parameters.
- Test deep links, reload, Back and Forward. Clear filters must restore the baseline and preserve unrelated route state. Keep focus in the search field while typing.

### Filter chips

Use a toggle button with a stable accessible name and `aria-pressed` for independent choices. For exclusive choices use a labeled radio group. Pair inversion with a visible check or shape cue in forced colors.

```css
.chip { color: var(--color-action); background: transparent; border: 1px solid currentColor; }
.chip[aria-pressed="true"] {
  background: var(--color-action);
  color: var(--color-on-action);
  border-color: var(--color-action);
  text-decoration: underline;
}
```

### Search width

Aim for 50ch when space allows. The unit measures the zero glyph advance and cannot guarantee a character count. Stack below wrapping filters at narrow widths. Check long queries, increased text size and a suggestion panel that fits the viewport.

```css
.list-search { box-sizing: border-box; inline-size: min(100%, 50ch); min-inline-size: 0; font-size: 1rem; }
```

## Navigation and brand parity

- Compare every changed route against the approved homepage shell. Preserve the logo or wordmark treatment, label order, destinations, header behavior and footer across apps and docs.
- Verify active `aria-current="page"`, keyboard order and mobile access. Document any explicitly approved divergence. Record discrepancies under `shell.brand_parity` or `shell.navigation_parity`.
- Check an opaque header over busy media at load, after scrolling and with the drawer open. Inspect rendered contrast in both themes, including translucent ancestor layers.
- Keep the header outside clipping slider contexts. Inspect hit testing at the edges and center, keyboard focus and sticky offsets. A large z-index cannot escape an ancestor stacking context.

### Mega-menu disclosures

- Use ordinary navigation links and disclosure buttons with `aria-expanded` and `aria-controls`. Enter or Space toggles. Tab reaches open links. Escape closes and restores trigger focus.
- Provide tap activation and outside dismissal. For optional hover, bridge gaps without blocking neighboring links. Keep the panel available while hovered or focused.
- Test slow diagonal travel, movement away, switching triggers and Escape with a stationary pointer. Cancel pending hover timers on dismissal and unmount.

### Pointer cues

Reserve pointer cursors for active targets. Preserve native text editing and selection. Pair grab handles with keyboard and single-pointer alternatives. Verify the action on nested icons and text, including disabled states.

### Skip link and route focus

- Place a localized skip link first in keyboard order. On focus reveal it above the header. Target a unique `<main id="main-content" tabindex="-1">` and verify subsequent Tab order.
- After a page change update the title and move focus to a meaningful heading or main landmark. Respect fragment navigation, history restoration and in-place filtering.
- Test sticky offsets on the actual scroller. Aim for complete visibility and a 3px contrasting outline with 2px offset. Keep native focus where custom styles fail.

### Breadcrumbs

For nested content, place a labeled breadcrumb navigation and ordered list above the page heading. Use the real information hierarchy. Keep separators decorative and identify the current item. Match any `BreadcrumbList` structured data to visible names, positions and destinations.

### Back to top

On pages longer than two screens provide a named link to a focusable top target. Aim for a 44 × 44 CSS pixel target clear of sticky tools and safe areas. If fixed, hide it from keyboard order while unavailable. Verify focus moves before it disappears and reduced motion scrolls instantly.

## Gallery groups and captions

- Assign a stable unique `data-gallery` slug and visible `data-gallery-label` per topic. Keep same-topic images in one ordered group. Test multiple groups on one page.
- Render title, description, credit and source where applicable from the same record in the figure and dialog. Connect the dialog to its title and concise description.
- For each eligible image expose the full source and caption with the initial markup. Prefer a real full-image link enhanced by the shared React component after hydration.
- Keep decorative backgrounds, logos, icons and unrelated links out. Set eligibility explicitly from the content model. Size and carousel classes cannot determine intent.

### Gallery activation

Use this predicate on validated records. Set `linked` from the actual anchor and `linkOptIn` only from that anchor’s explicit lightbox request. A group on an ancestor grants no such permission.

```js
export function opensGallery({ excluded, modified, linked, linkOptIn, zoomable, group, fullSrc }) {
  if (excluded || modified || (linked && !linkOptIn)) return false;
  return Boolean(zoomable && group && fullSrc);
}
```

- Preserve modified, middle-button, download, new-window and previously handled clicks. Cancel native navigation only when the enhanced action takes ownership.
- Test every initial and dynamically inserted item, including keyboard activation. Check the correct full image decodes or a retry and direct link appear.
- Provide named previous, next and close controls. Verify arrow keys, boundary behavior, caption updates, current position and Escape. Preserve manual pauses in automatic carousels.

### Modal focus and scroll restoration

- Prefer a named native dialog opened with `showModal()`. Choose initial focus for the task. Verify background inactivity, Tab and Shift+Tab at both boundaries and a visible close action.
- Capture coordinates before the first lock. Release only styles owned by that lock after the final overlay closes. Preserve other inline styles and nested scroll containers.
- On the same unchanged page call the returned function after unlocking. Pass the original trigger or a meaningful visible successor. Let the router handle page changes.

```js
export function captureReturn(page) {
  const left = page.scrollX;
  const top = page.scrollY;
  return target => {
    target.focus({ preventScroll: true });
    page.scrollTo({ left, top, behavior: 'instant' });
  };
}
```

Verify Escape, close button, supported backdrop and gesture dismissals from a scrolled page. Check focus and coordinates after layout settles. If content shrank, check the nearest reachable position and keep the successor visible.

## Images and icons

- Preserve a consistent grid rhythm with reserved aspect ratios. For incomplete data use approved artwork or an intentional text-only treatment. Verify missing and failed media.
- Write alternatives for the image’s purpose. Describe informative content, name image-only actions and use `alt=""` for decoration or redundant imagery. Provide equivalents for complex charts.
- Name informative inline SVGs with `role="img"` and a uniquely referenced title. Hide decorative icons from assistive technology. Verify each icon-only control has its own accessible name.

## Expandable cards and accordions

- Prefer native details and summary for simple disclosures. In a custom accordion use a heading with a button, synchronized `aria-expanded` and a unique `aria-controls` target.
- Hide collapsed panels with `hidden` and keep descendants out of keyboard order. Move focus to the trigger before hiding focused content. Reserve named regions for useful landmarks.
- Exercise Enter, Space, repeated toggles and dynamic additions. Check the last line and last action after font loading, translation and zoom. Remove height caps, masks and clipping on expansion.
- Keep state independent of animation events. Skip optional height transitions for reduced motion. Test interrupted transitions and immediate reopen.

## Forms

- Associate visible labels with editable fields, group related choices with legends and use native `required` where applicable. Set valid autocomplete tokens for recognized input purposes.
- Verify accessible names and instructions, including required formats. Mark invalid fields and associate specific errors via `aria-describedby`. Link the error summary back to fields.
- Prevent duplicate submissions while pending, expose progress and preserve entered values on failure. Test success, field errors, network failure, retry and keyboard focus.
- Where the project uses Turnstile, follow its server-side Siteverify contract and exercise expired challenges with approved test fixtures.

## Responsive sections

- Give prose, structured content and full-bleed media sibling containers. Aim for 65ch reading lines, fluid gutters and full available width for immersive media.
- Let timelines, dossiers, FAQs, team grids, partner strips and stat rows use the wider shell. Keep individual descriptions readable. Inspect inner caps before widening the shell.
- Distinguish adjacent sections with headings, spacing, dividers or background treatments. Verify hierarchy without color alone.
- Inspect 320 CSS pixels, 400% zoom from 1280px, and 1680, 2560 and 3840px widths. Check document overflow, scrollbar space, clipping and excessive unused space.

### Comparison tables and grids

Use a visible caption, column and row headers with appropriate scope, and explicit header associations for complex matrices. Give wide tables the available shell. Keep every comparison reachable. For inherently two-dimensional data allow a labeled keyboard-scrollable local region. If stacking rows, retain labels and relationships. Test first and last columns and avoid page-wide horizontal scrolling.

## Progressive CSS

Verify the actual compiled cascade with support enabled and the base layout without each enhancement. Record a user-visible failure when a treatment breaks.

### Container queries

Size reusable components against an ancestor slot. Test the same viewport with narrow and wide slots. Keep viewport queries for page layout and user preferences.

```css
.card-slot { container-type: inline-size; }
.card-grid { display: grid; grid-template-columns: minmax(0, 1fr); }
@container (min-width: 40rem) {
  .card-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
```

### Parent state and nesting

Use `:has()` to enhance styling driven by real control state. Keep validation messages available independently. Verify native nesting specificity with the project build and shared layers.

```css
.field {
  &:has([aria-invalid="true"]) { border-inline-start: 3px solid currentColor; }
}
```

### Entering content

Keep inserted content readable by default. Pair `@starting-style` with an actual transition inside the motion opt-in. Follow the [motion examples](../11-motion-and-interaction-system/SKILL.md) and verify immediate rendering without support.

### Wrapping and color

- Try `text-wrap: balance` on short headings and `pretty` on prose. Check localized headings, long URLs and fallback wrapping at enlarged sizes.
- Derive variants from shared OKLCH tokens and `color-mix()`. Measure composited foregrounds over real backgrounds. Test hover, selection, disabled and focus in both themes and forced colors.
- Check WCAG AA text ratios of 4.5:1 for normal and 3:1 for large text, plus 3:1 for required non-text cues. Track project APCA targets separately.
