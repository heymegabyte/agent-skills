---
name: "frontend-stack"
priority: 2
pack: "frontend"
triggers:
  - "frontend"
  - "react"
  - "angular"
  - "ui"
paths:
  - "stack:react-vite"
last_reviewed: 2026-06-29
superseded_by: null
---

# Frontend Stack

Never write hand-rolled HTML files for any user-facing surface.

## Mandate

- Every user-facing surface (marketing, web apps, dashboards, admin consoles, calendars, customer portals, crew/worker portals, generated sites, landing pages, microsites, blogs, and interactive tools) MUST use the **single unified `ui.theme.tools` (`@theme.tools/ui`) stack**:
  - **React 19 + Vite + `ui.theme.tools` (`@theme.tools/ui` + `@theme.tools/themes` + `@theme.tools/blog`) + SSR/SSG + TanStack Router + Tailwind v4**
- **Exclusive `ui.theme.tools` Component Rule**: Build 100% of every project exclusively using `ui.theme.tools` (`@theme.tools/ui` 31-category catalog `C01`–`C31`, core primitives `Button`, `Card`, `Badge`, `Input`, `StatCard`, `SettingsTabs`, `CommandPalette`, `Breadcrumbs`, `SearchableSelect`, `TitleSwitcher`, `ErrorBoundary`, `LoadingSkeleton`, `FAQDisclosure`, `UniversalMegaMenuNavbar`, `UniversalSite`, `UniversalArticleReader`, and `<tt-*>` elements). When a component is needed that does not exist yet in `@theme.tools/ui`, add it to `heymegabyte/theme.tools` (`packages/ui/src/`) first and import its verified public export.
- **NO Angular / NO Spartan UI / NO dual-framework splits**: Never introduce Angular, Spartan UI, or a second framework app (such as `apps/dashboard` in Angular alongside `src/web` in React) in any repository.
- Hand-rolling `public/index.html` + `public/pricing.html` + `public/about.html` etc. = build fail.
- No "just one static HTML file" exceptions. Even a 1-page site uses the React 19 + Vite + `@theme.tools/ui` scaffold.

## React 19 + Vite + `ui.theme.tools` (`@theme.tools/ui`) — Canonical Stack for Every Project

### Core

- Treat `@theme.tools/ui` as the shared UI policy name. Read the actual dependency name and exports before installing or importing it.
- The inspected theme.tools checkout at `a62dacb1c` names its UI package `@theme-tools/ui`. Dotted and hyphenated scopes are distinct.
- Use React 19 with the Vite React plugin, TypeScript strict, Tailwind v4 tokens and Zod schemas. Check peer compatibility before upgrading.

### Rendering

- Generate public marketing HTML at build time with the React application's supported prerenderer, such as TanStack Start static prerendering.
- Enumerate parameterized routes and verify direct requests return the intended body, metadata, canonical URL and status without JavaScript.
- Never prerender private or personalized pages into shared assets. Use request-scoped SSR for personalized initial content.

### Hydration

- Hydrate the same initial markup and public data. Defer browser-only effects until the client mounts.
- Test hydration and direct navigation locally or on an approved independent runner with Chromium. Keep server secrets out of serialized state.

### Build output

- Verify the actual client output and SSR entry in the Vite and Wrangler configurations. Serve build output with Workers Static Assets.
- Test asset misses, protected routes, API responses and unknown URLs against the deployed routing rules. Keep the previous release recoverable.

### Routing

- Use TanStack Router with typed routes under `src/routes/` and shared layout components.
- Feature-detect navigation enhancements, respect reduced motion and preserve focus and history without transitions.
- Restrict speculative loads to public, safe reads. Exclude sign-out, private pages, expensive generation and every state-changing operation.

### State + data

- Use TanStack Query for server data. Separate caches by tenant, account and resource. Clear sensitive data when the session changes.
- Keep transient state local. Use Zustand when several views need the same client state.
- Use TanStack Form with Zod for field validation. Validate and authorize again on the server.

## File structure (React+Vite — canonical)

```
{project}/
├── src/
│   ├── routes/
│   │   ├── __root.tsx          # Layout: header, footer, auth-aware
│   │   ├── index.tsx           # Homepage /
│   │   ├── press.tsx           # /press
│   │   ├── pricing.tsx         # /pricing
│   │   └── ...
│   ├── components/
│   │   ├── Header.tsx          # auth-aware
│   │   ├── Footer.tsx
│   │   ├── CmdK.tsx
│   │   └── walkthrough/
│   ├── lib/
│   │   ├── auth.ts
│   │   └── api.ts
│   ├── app.css                 # Tailwind + design tokens
│   └── main.tsx                # Hydration entry
├── vite.config.ts
├── tsconfig.json
└── package.json
```

## NEVER

- Avoid hand-authored user-facing HTML, parallel UI kits and duplicate application frameworks. Do not commit dependency directories.
- Keep server-only libraries and credentials outside the client import graph.

## ALWAYS

- Verify the deployed layout with keyboard, pointer and touch. Check fallback images, dark and light tokens, zoom and motion preferences.
- Reuse [shared components](theme-tools-canonical-components.md) and apply the [website gates](website-page-and-site-gates.md).

## Existing project audit

- Inspect deployed routes and package manifests. Record legacy HTML and framework boundaries before planning migration.
- Compare user journeys and authorization before and after the change. Use [legacy Angular guidance](angular.md) only for maintenance.

## E-commerce surfaces

- Pair the shared React storefront with the approved backend per [e-commerce guidance](ecommerce-stack.md).
- Preserve the existing checkout and inventory contracts. Verify cart recovery and payment state using isolated test data.
