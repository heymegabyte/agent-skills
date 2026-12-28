---
name: "universal-mega-menu-navbar"
priority: 2
pack: "design"
triggers:
  - "navbar"
  - "header"
  - "mega menu"
  - "navigation"
  - "avatar"
  - "logo"
  - "dashboard shell"
paths:
  - "org:website_build"
last_reviewed: 2026-11-22
superseded_by: null
---

# Universal `@theme.tools` Mega-Menu Navbar, Ideogram Brand Emblem & Avatar-Circle Auth Standard

Use the shared `@theme.tools/ui` navbar on public pages, dashboards and admin shells. Preserve the skip link, landmark names and consistent order.

## Brand and primary action

- Use the approved transparent wordmark as the home link. Give it an accessible name with the brand and destination.
- For commissioned Ideogram concepts check typography, crop, alpha and contrast before adoption. Respect the project logo registry.
- Keep the main CTA visible. Use “Book the crew” and `/book` for a field-service project with that flow. Verify the actual destination elsewhere.
- **Heavy nav/menu font (`font-weight: 700`).** ALL top-navigation + menu items — nav links, menu/hamburger buttons, mega-menu links, and login/CTA buttons — render at a heavy weight (700). Lighter-than-700 nav text is a defect to fix on sight. (Canonical clause + selector list: `[[dogfood-theme-tools-main-and-logo-registry]]` § All Menu Items Are Always Heavy.)
- **Vertically center the bar's content — verify against the BAR's center, not item-to-item.** Logo, wordmark, nav links, and buttons sit on the navbar's vertical center. Measure each element's vertical center vs the bar's center (elements aligning with EACH OTHER while all sitting above center still fails). CSS-grid navbar gotcha: an empty wrapped cell (e.g. a SiteNavbar's empty `tt-site-navbar-utilities`) auto-flows to a 2nd implicit row, and a shorthand `gap` then adds a ROW-gap of DEAD SPACE that pushes content off-center and starves `align-content` — fix with `row-gap: 0` + `align-content: center` (not just `align-items: center`). (megabyte.space 2026-12-23: every item sat 12.5px above center; a prior pass passed it because it only compared items to each other.)

## Mega-menu disclosure

- Use one named button with `aria-expanded` and `aria-controls` referencing the panel ID. Keep normal links in categorized lists.
- Preserve `universal-mega-menu-trigger` and `universal-mega-menu-panel` test IDs. Hide closed contents from keyboard and assistive navigation.
- Support Enter and Space on the trigger, Tab and Shift+Tab through links, and Escape to close and return focus to the trigger.
- Update the preview on focus and hover. Preserve `mega-menu-featured-preview` and `mega-menu-preview-image`. Avoid requiring a second tap to navigate.
- Use real service, editorial, location and account destinations. Keep essential descriptions readable when images fail or the preview is hidden.

## Account slot

- Keep `universal-navbar-auth-slot`. While resolving session state avoid flashing another user's identity or privileged links.
- Show a named Login button with `navbar-login-avatar-button` when anonymous. Use `navbar-logged-in-avatar-circle` for the named account control.
- Include profile fallback initials, dashboard and sign-out actions. Recheck authorization on the server. Label demo sessions separately.

## Field-service editorial content

- For commissioned two-host guides use VoiceKit with approved voices and the Maya and Brian ten-turn format. Avoid implying real endorsements.
- Place the single-bar player in the article. Provide a labeled play/pause control, seek buttons, time, speed, volume and a speaker-labeled transcript.
- Start only on request. Keep the waveform optional and stop it when paused or reduced motion is selected.
- Compose relevant `@theme.tools/blog` summaries, comparisons, galleries, checklists, attribution and citations in reading order.
- Keep internal library names out of headings and avoid stacked tab panels. Test keyboard access and reflow.
