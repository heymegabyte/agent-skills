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
- **Exclusive `ui.theme.tools` Component Rule**: Build 100% of every project exclusively using `ui.theme.tools` (`@theme.tools/ui` 31-category catalog `C01`–`C31`, core primitives `Button`, `Card`, `Badge`, `Input`, `StatCard`, `SettingsTabs`, `CommandPalette`, `Breadcrumbs`, `SearchableSelect`, `TitleSwitcher`, `ErrorBoundary`, `LoadingSkeleton`, `FAQDisclosure`, `UniversalMegaMenuNavbar`, `UniversalSite`, `UniversalArticleReader`, and `<tt-*>` elements). When a component is needed that does not exist yet in `@theme.tools/ui`, add it to `heymegabyte/theme.tools` (`packages/ui/src/`) first and import it from `@theme.tools/ui`.
- **NO Angular / NO Spartan UI / NO dual-framework splits**: Never introduce Angular, Spartan UI, or a second framework app (such as `apps/dashboard` in Angular alongside `src/web` in React) in any repository.
- Hand-rolling `public/index.html` + `public/pricing.html` + `public/about.html` etc. = build fail.
- No "just one static HTML file" exceptions. Even a 1-page site uses the React 19 + Vite + `@theme.tools/ui` scaffold.

## React 19 + Vite + `ui.theme.tools` (`@theme.tools/ui`) — Canonical Stack for Every Project

### Core

- **Vite 8** (Rolldown/Rust unified bundler, 10–30× faster builds) w/ React plugin
- **React 19** (with Server Components when warranted)
- **TanStack Router** for type-safe client routing
- **TanStack Start** OR **vite-plugin-ssr / vike** OR **Vite SSG (`vite-ssg`)** for SSR/SSG
  - Default: `vite-ssg` for marketing sites (prerender at build → static HTML + hydration)
  - Dashboards w/ auth: TanStack Start (server functions + SSR streaming)
  - **Escape hatch for an EXISTING client SPA you can't cheaply convert (`<BrowserRouter>`, ~dozens of `window`-using components): browser-prerender (react-snap pattern).** A postbuild step serves `dist/` + runs the built app in headless Chromium (Playwright) per route, saving the fully-rendered HTML → `dist/<route>/index.html`. Captures body content + per-route head + JSON-LD with ZERO component/SSR-compat changes (no `window`-guarding). Proven on `template.projectsites.dev` (PR #4): `/about` `#root` 0→138 words server-side. Needs Chromium at build (run locally or on an approved independent runner with Chromium). Satisfies the server-rendered-body gate when a full SSG migration is too costly.
- **Tailwind v4** CSS-first config in `app.css`
- Resolve components through `@theme.tools/ui`. Add missing primitives upstream before using them in a product.
- **TypeScript 7.0** (native Go compiler) strict
- **Zod** at every API + form boundary

### Build output

- `dist/client/` — static HTML + JS + CSS + per-route prerendered HTML
- `dist/server/` — SSR bundle if dynamic routes (skip for pure SSG)
- Upload to R2 marketing/ via `wrangler r2 object put` for CF-hosted sites
- OR deploy to Cloudflare Pages / Workers Sites directly

### Routing

- TanStack Router w/ file-based routes under `src/routes/`
- Layout components share header/footer (auth-aware) so marketing surface knows when signed in
- View Transitions API for nav (`document.startViewTransition`)
- Speculation Rules prerender on hover

### State + data

- TanStack Query for server state
- Zustand for client-only state (NEVER Redux for new code)
- TanStack Form for forms w/ Zod schemas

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

- Hand-rolled `public/{page}.html` for user-facing content
- Hand-rolled `public/css/site.css` + `public/js/site.js` + 20 HTML pages
- jQuery, Vue, Svelte, SolidJS, Qwik for new projects (legacy maintenance OK)
- Next.js when Vite+SSR or Astro covers (Brian's preference — Next.js OK only when explicitly requested for ISR or middleware patterns)
- Plain vanilla JS modules in `public/js/` for new sites. Bolt.diy or generated business sites are React+Vite. Marketing surfaces are React+Vite+SSR.
- Check in `node_modules/`. Always `.gitignore`.

## ALWAYS

- SSR or SSG for every marketing surface (build-time prerender min).
- TypeScript strict. Zod at boundaries.
- Tailwind v4 + design tokens via CSS-first config.
- TanStack (Router, Query, Form, Table) over alternatives.
- View Transitions API + Speculation Rules + `<picture>` AVIF + WebP fallback.
- Single shared layout component for auth-aware header + footer.

## Existing project audit

- Hand-rolled `public/*.html` for user-facing → refactor backlog. Don't add MORE hand-rolled HTML. Refactor to canonical stack OR mark for sunset.
- Generated business sites (`/sites/{slug}/`) shipped by ProjectSites already use Vite and React. Apply the current ui.theme.tools component mandate when updating them.

## E-commerce surfaces

- E-commerce (product catalog + cart + checkout + inventory) pairs the canonical frontend stack with **Medusa.js** headless commerce backend per `ecommerce-stack.md`
- Never roll your own cart/checkout/inventory schema
- Medusa Next.js starter NOT permitted
