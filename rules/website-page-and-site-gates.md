---
last_reviewed: 2026-12-21
superseded_by: null
name: "website-page-and-site-gates"
priority: 2
pack: "website-build"
triggers:
  - "build a website"
  - "every page"
  - "every site"
  - "page gates"
  - "site gates"
paths:
  - "org:website_build"
---

# Website Page & Site Gates

Check site-wide requirements once per release, then verify each page and its interactive elements in the running build.

> Use React components from `@theme.tools/ui` for mandatory rolling counters and first-load reveals per `[[cinematic-ui-patterns]]`.

## Every page

- Keyphrase FIRST
- Title 50–60 chars
- Meta desc 120–156 chars
- One H1 in HTML shell (prerender)
- Canonical
- **`<head>` AND `<body>` content MUST be server-rendered per-route, NEVER client-only.**
  - Google can render JavaScript. Provide useful content to clients that skip rendering or encounter script failures.
  - Use React SSR or SSG. Check direct requests to nested routes before hydration.
  - Reject fallback shells that repeat the home title, canonical or body on distinct pages.
  - Worker `HTMLRewriter` can set title, description, OG, Twitter, canonical and language by pathname. Verify the body independently.
  - Gate: RAW-HTTP `curl` (no JS) must show the page's H1 + body text. Incident: njsk.org pass-10 (site-wide `canonical=/` on all 32 routes).
- JSON-LD per page only when accurate. WebPage is floor; add Organization/BreadcrumbList/FAQPage/Person/Product/Service ONLY when describing real entities. Never pad.
  - **MUST be server-rendered in raw HTML — NEVER client-injected only.** Gate: RAW-HTTP `curl` must show `<script type="application/ld+json">` per route.
- FAQPage only when real Q&A exists. Never fabricate.
- OG 1200×630 ≤100KB **branded card** (NOT scraped photo)
- 2+ internal links, 1+ outbound
- Yoast GREEN
- `<meta name="color-scheme">` present
- Use DNS-prefetch and preconnect only for critical external origins when consent permits.
- Font woff2 preload for primary display + body
- Limit speculative prerendering to safe navigations. Exclude sign-out and state changes. Defer analytics until activation.
- `fetchpriority="high"` on LCP `<img>` AND its preload link

## Every site (REQUIRED)

- `site.webmanifest` w/ `screenshots[]` 3+ form_factor:"wide"|"narrow", working `shortcuts[]`. Include `share_target`, `file_handlers` and `protocol_handlers` only with implemented and tested handlers.
- `robots.txt` — split AI crawlers by purpose, never blanket-block:
  - **Allow (search/retrieval)**: `OAI-SearchBot`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`
  - **Disallow (training and reuse policy)**: `GPTBot`, `ClaudeBot`, `Google-Extended`, `Applebot-Extended`, `CCBot`, `Bytespider`
  - Explicit `Allow`/`Disallow` per UA — never default
  - Fetch live robots.txt. Reconcile Cloudflare managed directives with origin groups. Test the effective policy per crawler.
- `humans.txt`
- `sitemap.xml` — every `<url>` has `<lastmod>`
  - **`<lastmod>` MUST reflect when the URL's content changed, NOT build time.** Stamping `TODAY` on every build → Google stops trusting the field (developers.google.com/search/blog/2023/06/sitemaps-lastmod-ping).
  - Keep one writer for committed `{ url: { hash, lastmod } }` records. Preserve unchanged dates. Derive changes from verified content history and reject build-time defaults.
  - Reference impl: brickcitylabor `scripts/lib/sitemap-lastmod.mjs`.
- `browserconfig.xml`
- `.well-known/security.txt`
  - Check live HTTPS response for UTF-8 plain text, Contact and future Expires per RFC 9116. Identify the active edge or origin source before correcting drift.
- `favicon.ico` + `favicon-16x16.png` + `favicon-32x32.png`
- `apple-touch-icon.png` (180×180)
- OG image
- Active offline worker with an emergency rollback path. Unregister only the affected worker and delete only caches owned by this application during rollback.

### Optional

- `llms.txt` is a proposed convention. Include only current, verified public links.

### Asset rules

- Every internal asset ref must resolve to real file in build (**asset existence gate**)
- PNG >200KB → re-encode AVIF primary with responsive WebP or JPEG fallback.
- Omit JPEG XL from default output.
- JS chunks ≤250KB gzip via route code-splitting (React.lazy + manualChunks)

## Every site (interactive)

- Full-featured Lightbox component mounted in Layout
- ALL major image groups wrapped in `[data-gallery="<id>"]` (services/gallery/team/blog hero/testimonials/before-after)
- Bundle MUST contain `data-zoomable` AND `data-gallery` strings — verified by `build_validators.ts`
- Lightbox: Esc/←→/Home/End/Tab focus-trap, swipe (Pointer Events ≥40px), pinch-zoom, double-tap, neighbor preload via `<link rel="preload" as="image">`, role="dialog" + aria-modal + aria-label + aria-live counter, `prefers-reduced-motion`
- Custom hostname canonical when `primary_hostname` set (not default `*.projectsites.dev`)
- For local businesses: `tel:` link in nav

## Every contact page WITH a headquarters / physical address (REQUIRED)

- **Full-width Google Maps widget is MANDATORY** on any contact/page showing HQ/address.
- Pin the exact address. Use a Google Maps share-generated iframe or Maps Embed API with a restricted key.
- Frame the map in brand colors. Place a logo card with business name, address and directions alongside it. Preserve controls and attribution at every width.
- Verify the pin and the keyless directions link (`https://www.google.com/maps/dir/?api=1&destination=<encoded address>`).
- `loading="lazy"` + `title` on the iframe; never block LCP (place below the fold).
- Build-fail when a contact/HQ page renders an address but no embedded map.

## Every clickable entity

### Build-break (must link)

- Email → `<a href="mailto:user@domain">`
- Phone → `<a href="tel:+1NNNNNNNNNN">` (E.164, strip formatting)
- URL → `<a href>` w/ `target="_blank" rel="noopener noreferrer"` for external
- Product/service/feature w/ dedicated route → `<Link>` to that route
- Unlinked email or phone in shipped HTML = build fail

### Warnings (visible in console, not build-failing)

- Street address → `<a href="https://www.google.com/maps/dir/?api=1&destination=<urlencoded>">`
- PO Box / no-direction-target → `<a href="https://www.google.com/maps/search/?api=1&query=<urlencoded>">`
- Named institution/org/journal/conference/publication in body → hyperlinked to canonical URL (never "click here" / "learn more")
- SKU/EIN/DOI/ISBN/arXiv-id → linked to authoritative registry

### Validator

Use `validate-hyperlinks.mjs` to flag candidates in dist/ HTML. Inspect visible text and enclosing anchors before assigning failures. Verify live destinations independently.

- Build-fail on unlinked email regex `[\w.+-]+@[\w-]+\.[\w.-]+`
- Build-fail on unlinked US phone `(\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4})`
- Warn on unlinked address `(P\.?O\.? Box \d+|\d+ [A-Z][a-z]+ (Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr))`
- Warn on unlinked named institutions in body copy

## Every form

- Use invisible Turnstile for the no-widget profile. Managed widgets with `interaction-only` can still prompt. Require server-side Siteverify success and expected hostname/action before writes. Reject expired and replayed tokens.
- Zod
- Amazon SES — every send path passes the `[[email-deliverability]]` gate (SPF+DKIM+DMARC, RFC 8058 one-click unsub on marketing, spam <0.3%)

## Every historical timeline (`[[timeline-authenticity]]`)

- Photos ONLY from Wikimedia Commons / Library of Congress / NPGallery / NPS / NYPL Digital / state historical societies / institution's archives / verified press wire
- NEVER DALL·E, GPT Image, Midjourney, Ideogram, Stable Diffusion, "evocative" stock next to dated event
- NEVER decorative gray boxes or placeholder silhouettes
- Blank entry > faked entry
- Build gate: `validate-timeline-photos.mjs` rejects `/dall-?e/i|/ai-bank/|/midjourney/i|/ideogram/i|/stable-?diffusion/i|stock-site domains` without primary-source whitelist. Verify provenance and reuse rights against the source record even when filename checks pass.
- Required per photo: `image` URL, `imageAlt` (factual, never inventing), `imageCredit` ("Author · Source institution · License · Year")
- Contextual photos (1860 Brady portrait next to 1846 event) MUST disclose rhyme in alt ("representative of the era")

## Universal Quick Launch + Help (site and app)

- Use the canonical theme.tools shell/shortcut/overlay contract from `[[theme-tools-canonical-components]]`; never create page-local shortcut registries or competing modals.
- `Meta+K` / `Ctrl+K` opens searchable, permission-filtered Quick Launch AND immediately focuses text input — caret blinking, zero extra clicks.
- `Meta+?` / `Ctrl+?` opens contextual Help plus the generated shortcut directory; both Quick Launch and Help also have visible buttons.
- React: `requestAnimationFrame(() => inputRef.current?.focus({preventScroll:true}))` after open-state flips
- HTML: `autofocus` + post-mount `.focus()`
- `prefers-reduced-motion` → skip enter animation but STILL focus
- If already open, Cmd+K re-focuses + selects existing text
- Ignore composing input, normalize operating-system modifiers and keyboard layouts, suppress global commands in editable surfaces unless explicitly allowed, and fail validation on unresolved duplicate chords.
- Esc closes only the top overlay → returns focus to its trigger element and restores prior scroll (a11y).
- Build gates: Playwright exercises visible controls plus `Meta/Ctrl+K` and `Meta/Ctrl+?`, asserts focus, Escape restoration, editor-collision handling, mobile/200%-zoom usability, and reduced-motion behavior.

## See

- `[[always]]` — universal cross-cutting rules
- `[[website-build-manifest]]` — indexes these gates · `[[email-deliverability]]` · `[[timeline-authenticity]]` · `[[legal-and-error-surfaces]]`
