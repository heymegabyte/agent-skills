---
name: "theme-tools-consumer-shell-and-json-render"
priority: 3
pack: "core"
description: Use when composing a consumer shell from theme.tools components and a json-render catalog.
triggers:
  - "compose a thin consumer shell"
  - "json-render consumer shell"
---

# theme.tools Consumer-Shell & json-render Mandate

Every new website/app in the estate is a THIN CONSUMER SHELL that ADAPTS `@theme-tools/ui`
(+ the `@theme.tools/*` domain packages) components, composed and — where dynamic/agent-driven —
rendered through **json-render**. It is NEVER a standalone app that hand-rolls its own primitives.
When theme.tools lacks something, you EXTEND theme.tools (improve a package or add one) and consume
it — **expanding theme.tools to cover all possibilities**. (Brian directive, nuclear.megabyte.space
2026-12-20, after a site shipped fully standalone.)

Cross-links: `[[theme-tools-first-storage]]` · `[[theme-tools-canonical-components]]` ·
`[[theme-tools-skill-integration]]` · `[[dogfood-theme-tools-main-and-logo-registry]]` ·
`[[frontend-stack]]` · `[[one-canonical-seam]]` · `[[interconnectedness]]` · `[[agent-readable-by-default]]`.

## The mandate

- A consumer repo holds routes, content, bindings, domain composition, and thin glue — **NOT reusable
  UI**. Buttons, cards, inputs, badges, stat cards, command palettes, footers, breadcrumbs, nav, error
  boundaries, settings tabs, reveals, brand wordmarks → import from `@theme-tools/ui`, never typed by hand.
- Consume the PUBLISHED packages at the latest floating version through the Nexus npm proxy:
  `@theme-tools/ui`, `@theme-tools/themes`, `@theme-tools/testing`, plus the `@theme.tools/*` domain
  packages the product needs. Import `@theme-tools/ui/styles.css` once. Use `cn()` from ui for class merging.
- **json-render** (`@theme.tools/agent-ui`): express data-driven / agent-generated / generated-site UI as a
  JSON component tree validated against the catalog via `validateJsonRenderComponentTree(root, catalog, maxDepth)`,
  then render from the catalog — not bespoke JSX. Idea explorers, dashboards, generated business sites, and LLM
  copilots are catalog-driven json-render surfaces (`[[agent-readable-by-default]]`).
- **Extend, don't fork.** Need a Math/equation renderer, a physics/science viz, a chart, a new widget
  theme.tools lacks? Author it IN theme.tools first (a new `@theme.tools/<domain>` package or an addition to
  `@theme-tools/ui`), add a changeset, land it on theme.tools `main`, then consume it. You are an owner
  (`[[theme-tools-first-storage]]`). The consumer NEVER becomes the canonical home for reusable code.
- Keep the browser/server boundary clean — a React component and a Worker handler live in separate
  packages/subpath exports (`[[theme-tools-skill-integration]]`).

## HOW — the consumer build recipe (every new site)

1. `pnpm add @theme-tools/ui @theme-tools/themes` (resolves via Nexus→npm). Import `@theme-tools/ui/styles.css`.
2. Compose every page from ui primitives + the relevant `@theme.tools/*` domain packages; merge classes with `cn()`.
3. Data / agent / generated-site surfaces → the json-render catalog pattern, not bespoke JSX.
4. A missing capability → extend theme.tools (land + changeset + push `main`) → consume it.
5. Thin-consumer verify (drift gate): grep the repo for a hand-rolled `Button`/`Card`/`Nav`/`Footer`/`Badge`/
   `Input` — any local primitive is drift to replace with `@theme-tools/ui`.

## Anti-patterns (the miss this kills)

- A new site built as a standalone React app with hand-rolled Button/Card/Nav/Footer/primitives + bespoke
  viz, importing nothing from `@theme-tools/ui` (nuclear.megabyte.space pass-1).
- Putting reusable components (Math renderer, charts, science viz, widgets) in the consumer repo instead of theme.tools.
- Bespoke JSX for a data/agent-driven surface that should be catalog-driven json-render.
- Pinning an old theme.tools version instead of consuming latest + redeploying on publish.

## Reference incident (nuclear.megabyte.space, 2026-12-20)

Built the whole app standalone (own Nav / Footer / Button / Card / StatCard / 7 viz, zero `@theme-tools/ui`).
Brian: *"something went dramatically wrong … you should have fully leveraged theme.tools … each repository
basically an adaptation of theme.tools components that are included with json-render … expanding theme.tools
to cover all possibilities."* Correction: adopt `@theme-tools/ui` primitives + CommandPalette; contribute the
new Math (KaTeX) + physics-viz components UP to theme.tools as new capabilities; and author this rule so every
future site is a thin theme.tools/json-render shell by default.
