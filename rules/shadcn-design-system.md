---
last_reviewed: 2026-12-12
superseded_by: null
name: "shadcn-design-system"
priority: 2
pack: "frontend"
triggers:
  - "shadcn"
  - "migrate radix components"
paths:
  - "**/components.json"
---

# Migrating existing shadcn/ui components

Use this guide when maintaining or migrating existing shadcn or Radix components. For new surfaces follow `[[frontend-stack]]` and `[[theme-tools-canonical-components]]`. Use React 19, Vite and `@theme.tools/ui` across marketing and authenticated routes.

## Identify the implementation

- Inspect actual imports, the lockfile and the local component source. [components.json](https://ui.shadcn.com/docs/components-json) is optional and may redirect CLI output through aliases.
- Look for local behavior, analytics, validation and theme overrides. The [shadcn distribution model](https://ui.shadcn.com/docs) gives consumers editable source, so installations can differ.
- Capture the current user journey with keyboard and pointer before touching a working control. Record any defects separately from behavior to preserve.

## Choose a replacement

- Verify exports, types and stories for the installed shared UI package. Match behavior and accessible semantics before selecting a component.
- Map site controls such as links, cards, accordions and navigation first. Preserve destinations, heading order and expanded state.
- For dashboards, preserve table sorting and pagination, dialog focus, selection, error recovery and form submission semantics. Follow `[[zod-everywhere]]` for validation.
- If a reusable primitive is missing, extend and test the shared package under the applicable ownership rules. Keep product data and workflow decisions in the consumer.

## Integrate and verify

- Preserve intentional token choices with [Tailwind theme variables](https://tailwindcss.com/docs/theme). Check light and dark variants against `[[text-contrast]]`.
- Test motion preferences, touch, keyboard and zoom. [Radix accessibility guidance](https://www.radix-ui.com/primitives/docs/overview/accessibility) leaves labelling and integration work to the application.
- For a modal, verify the name, initial focus, tab containment, Escape and focus return against the [WAI dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).
- If the opener disappears, move focus to a logical next control. Check deep links, back navigation and visible focus after route changes. Verify restored form input and field-level errors.
- Remove old imports, aliases and dependencies only after checking remaining consumers and replaying the baseline journeys. Retain a rollback path.

## Failure conditions

- Copying fresh parallel component trees into an application, inventing a shared export or assuming that a library guarantees conformance.
- Losing visible labels, brand semantics, form errors, interaction states or existing keyboard support during migration.

See `[[website-build-manifest]]` for the full release checks.
