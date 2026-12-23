---
name: "theme-tools-json-render-site-flow"
priority: 2
pack: "core"
description: Use when building a website from JSON via theme.tools + json-render — the template → MCP → SiteConfig → UniversalSite flow, consumable-subpath map, and the dot-scope packaging blocker.
triggers:
  - "json-render"
  - "build a site from JSON"
  - "build a website from JSON"
  - "theme.tools site"
  - "site.json"
  - "UniversalSite"
  - "SiteConfig"
  - "minimal code website"
  - "rapidly build websites"
  - "master site template"
  - "theme.tools MCP compile_site"
---

# theme.tools + json-render.dev — Build Sites From JSON (verified flow)

The canonical path to build a website as a THIN consumer: start from the master template, express the site as a compact JSON `SiteConfig`, render it with theme.tools' `UniversalSite` engine, and extend theme.tools when the catalog lacks a component. Almost all reusable code lives in theme.tools; the consumer repo is routes + bindings + content + the `site.json`. Verified against `@theme-tools/ui@1.0.86` + the theme.tools checkout on 2026-12-23.

Cross-links: [[theme-tools-consumer-shell-and-json-render]] · [[theme-tools-compact-json]] · [[theme-tools-canonical-components]] · [[theme-tools-first-storage]] · [[greenfield-saas-prompt-hydration]] · [[theme-tools-skill-integration]]

## The two json-render systems (don't confuse them)

- **System A — the SITE engine (`@theme-tools/ui/site-engine`).** `UniversalSite({ config })` renders a full multi-route site from a typed, serializable `SiteConfig` JSON. This is "build a website from JSON." Lifecycle helpers: `validateSiteConfig`, `normalizeSiteConfig`, `mergeSiteConfigPreservingUserEdits`, `migrateSiteConfig`; `SITE_100_PRESET_CONFIGS` + `resolveSitePresetByTaxonomyId('SITE-001'..'SITE-100')` are ready bases; `SITE_CONFIG_JSON_SCHEMA` is the Draft-2020-12 schema.
- **System B — the AGENT-UI validator (`@theme.tools/agent-ui`).** `validateJsonRenderComponentTree(root, catalog, maxDepth)` is a stateless allowlist VALIDATOR for a generic `{component, props, children}` tree (rejects unknown components, `on*`/`dangerouslySetInnerHTML`, `javascript:` URIs). It is for AG-UI / MCP-Apps / agent-streamed UI — a security gate, not a site renderer. Pair it with System A, never mistake it FOR System A.

## The SiteConfig shape (System A spec you author)

- `SiteConfig = { schemaVersion:'1.0.0', siteId, presetNumber, presetId, presetCategory, title, tagline, approvalStatus, aliases, suitability, theme, localization, routes[], collections[], capabilities[], actions[], principalWorkflow, componentLinks[], provenance }`.
- A route = `{ id, path, title, description, accessPolicy:'public'|'authenticated'|'role-restricted', indexable, blocks[] }`.
- A block = `{ id, kind, title, subtitle?, slot:'header'|'main'|'sidebar'|'footer', items?[{id,label,detail,badge?,href?,priceFormatted?}], steps?, registeredCalculatorModel?, registeredQuizGameEngine?, registeredEditorMode?, actionRef?, collectionRef?, articleFixtureId? }`.
- **16 `SiteBlockKind`s:** `hero · feature-grid · collection-catalog · booking-scheduler · commerce-checkout · editorial-article · interactive-playground · analytics-workspace · kanban-pipeline · calculator-tool · quiz-game-hub · multi-step-form · pricing-table · faq-accordion · status-monitor · directory-map`.
- Interactivity is CONFIGURED, never coded in JSON: calculators pick a `registeredCalculatorModel` (`unit-dimensional-converter`, `compound-roi-estimator`, …); games pick a `registeredQuizGameEngine`; data pages bind a `collectionRef` → `SiteCollectionDefinition`. Config selects registered shared implementations; it never executes arbitrary code.

## The flow (template → MCP → JSON → render → deploy)

1. **Start from the master template** — `theme.tools/templates/master-site-template` (`index.html` + `src/main.tsx` + `src/App.tsx` composing `ComingSoonPage` + the site renderer + `src/site.json` + `worker/index.ts`). Materialize a fresh isolated copy; a brand-new site is a Coming-Soon page until `site.json` is filled. Never hand-roll `public/{page}.html`.
2. **Draft the spec via the theme.tools MCP** (`https://theme.tools/mcp`): `theme_tools_compose_thin_shell_manifest(repoName)` → the `schemaVersion:2` manifest + 28-library bindings; `theme_tools_search_sites` → draft one route per returned path; `theme_tools_compile_site({ …, requireComplete:true })` → a validated spec; or `theme_tools_generate_site({ query, title, tagline })` for a one-call draft. Save ONLY `structuredContent.spec` to `src/site.json` (public content only — the browser downloads the whole document).
3. **Render** — `App.tsx` passes `site.json` to `UniversalSite`. Zero bespoke components for anything the catalog covers.
4. **Extend when the catalog lacks it** — add the component to theme.tools (package + changeset, land on `main`, publish), register it in the catalog, then reference it from JSON. Never re-implement a reusable component in the consumer ([[theme-tools-first-storage]]).
5. **Deploy** the consumer shell to CF Workers; verify live.

## Consumable-surface map (as of `@theme-tools/ui@1.0.86` — VERIFY per version)

- **Works today (import these):** `@theme-tools/ui/primitives` (171 React components incl. Button, Card, Badge, StatCard, SiteFooter, ErrorBoundary, CommandPalette), `/catalog` (690 catalog descriptors), `/c01`–`/c31` (category component modules — Hero, Section, FeatureGrid, MetricCard, ResponsiveGrid, CTASection, FAQ, charts in c10, marketing in c11), `/editorial`, `/coming-soon`, `/card` `/badge` `/button`, `/styles.css`.
- **BLOCKED today (do not assume they import):** `@theme-tools/ui/site-engine` (the `UniversalSite` json-render engine) and `@theme-tools/ui/agent-ui` — they throw `ERR_MODULE_NOT_FOUND @theme.tools/auth`. See the scope-split blocker below.

## The scope-split blocker (why json-render isn't consumable yet)

- **The bug:** the theme.tools monorepo names 54 workspace packages `@theme.tools/*` (DOT) but publishes only 4 as `@theme-tools/*` (HYPHEN: `ui`, `themes`, `testing`, …). The published `@theme-tools/ui` source still imports `@theme.tools/auth` (and 27 other dot-scope peers) inside `site-engine`/`agent-ui`/parts of the catalog → a consumer installing `@theme-tools/ui` cannot resolve them → `site-engine` import fails.
- **Net effect:** the primitives + most catalog components tree-shake clear of the dot-scope peers and work; the json-render ENGINE does not. So "AI → JSON → site via `UniversalSite`" is infrastructure-complete but **not consumable from the registry** until theme.tools makes `@theme-tools/ui` self-contained (bundle the dot-scope deps at build) OR publishes the `@theme.tools/*` peers OR rewrites the internal imports to the published hyphen scope.
- **Always verify, don't assume:** before claiming a theme.tools subpath is usable, `node -e "import('@theme-tools/ui/<subpath>')"` in the consumer. A subpath that exists in `exports` can still fail on a transitive unpublished peer (origin incident: nuclear.megabyte.space, 2026-12-23).

## Working TODAY — bypass the blocked wrapper with the raw engine (verified)

The theme.tools `site-engine` wrapper is blocked, but the **underlying json-render engine is published + consumable**: `@json-render/react` + `@json-render/core` install cleanly (nuclear verified, 0.24.0). So you can render a site from JSON TODAY by wiring the raw engine to the CONSUMABLE theme.tools primitives — no `UniversalSite` needed:

```ts
import { defineCatalog } from '@json-render/core';
import { createRenderer } from '@json-render/react';
import { schema } from '@json-render/react/schema';
import { z } from 'zod';
// catalog: component name → Zod prop schema
const catalog = defineCatalog(schema, { components: { LinkCard: { description: '…', props: z.object({ to: z.string(), title: z.string() }) } }, actions: {} });
// renderer: component name → a theme.tools-backed React impl (element.props is typed; children is rendered)
const Renderer = createRenderer(catalog, { LinkCard: ({ element }) => <Card asChild><a href={element.props.to}>{element.props.title}</a></Card> });
// spec is a FLAT tree: { root, elements: { key: { type, props, children? } } }
<Renderer spec={{ root: 'c', elements: { c: { type: 'LinkCard', props: { to: '/x', title: 'X' } } } }} />
```

- `createRenderer(catalog, componentMap)` → a React component taking `{ spec, state?, functions?, onAction?, fallback? }`. Props support `$state`/`$item`/`$computed`/`$template`/`$cond` expressions for dynamic/data-bound values. Unknown components + `on*`/`dangerouslySetInnerHTML`/`javascript:` are rejected.
- This is the pragmatic consumer pattern until `site-engine` is unblocked: own a SMALL catalog of consumer components → theme.tools primitives, author page content as a plain `Spec`, render with zero bespoke JSX. An agent (or human) extends the page by editing the JSON tree, not React. Reference impl: nuclear.megabyte.space `src/json-render/larmor-render.tsx` + `src/data/home-content.spec.ts` (Home content sections render from JSON, verified live 2026-12-23).
- When `site-engine` unblocks, swap the local catalog for theme.tools' shared `websiteCatalog` + `UniversalSite`.

## Doctrine (what "train the agent" means here)

- **Almost all reusable code lives in theme.tools.** The consumer is a thin shell: routes, bindings, content, `site.json`, brand token mapping (`--color-*`, `--font-*`), and ONLY genuinely-unique domain code. If a second site could reuse it, it belongs in theme.tools.
- **Template-first, JSON-first, minimal code.** A new site = master template + the smallest meaningful `SiteConfig`. Reach for bespoke JSX only for what no catalog component + no `registered*` model can express — then contribute that upward.
- **Honest boundary (content site vs interactive app).** System A expresses conventional content/marketing/SaaS/education sites from JSON beautifully. An app whose core value is bespoke interactivity NOT in the catalog or the `registered*` allowlists (custom WebGL/3D, specialized scientific viz, novel editors) cannot be force-fit into `SiteConfig` without gutting it — do NOT downgrade a rich bespoke surface into generic blocks ([[subtraction-first]], [[kill-the-cliche]]). The correct minimization is to CONTRIBUTE those components to theme.tools so they become catalog/`registered*` entries, then reference them from JSON. Until then they are the justified bespoke remainder.
- **No consumable `Equation`/Math or published science-viz yet** — a consumer's KaTeX wrapper / custom viz stays local only until the matching theme.tools package is published & consumable; capture the contribution as an OpenSpec change rather than leaving it stranded.

## Verify

- Does the consumer render from `site.json` via `UniversalSite` (once unblocked), or is it still hand-rolled JSX that duplicates catalog components? The latter is drift.
- Did every "theme.tools has X" claim get an actual import/render check at the installed version?
- Was a missing component CONTRIBUTED to theme.tools (not re-implemented locally)?
- Is `site.json` public-content-only, schema-valid (`validateSiteConfig`), and is the consumer tracking the latest published theme.tools range?
