---
last_reviewed: 2026-06-29
superseded_by: null
name: "build-validators-manifest"
priority: 2
pack: "website-build"
triggers:
  - "build a website"
  - "build_validators"
  - "build gate"
  - "validator"
paths:
  - "org:website_build"
---

# Build Validators Manifest (scaffold ALL of these into `build_validators.ts`)

Use this manifest to implement the generated site's `scripts/build_validators.ts` and `scripts/validators/`. Check the actual template first. Retain human review under `[[website-completeness-checklist]]`.

Each row gives the validator, failure code and checklist reference. Record applicability against declared routes, features and approved content requirements.

## Routes & structure

- **validate-links** — follow internal links on the built server and detect soft 404s, redirect loops and missing fragments. Fail `routes.dead_link`. (#1)
- **validate-page-set-completeness** — every org-type standard route exists (nonprofit floor 14+, etc.). Fail `routes.page_missing`. (#2)
- **validate-route-metadata** — RAW-HTTP per route: unique server-rendered title/desc/canonical/OG, no shared index head. Fail `meta.client_only` / `meta.duplicate`. (#3, #50)
- **validate-body-content** — RAW-HTTP per route: the static HTML `<body>` contains the real page content (an `<h1>` + a meaningful body text length), NOT an empty `<div id="root">`. Test before hydration for clients without script execution. Fail `ssr.empty_body`. (#3)
- **validate-ssr-head** — RAW-HTTP: routes don't all share the homepage head (SPA-fallback + no prerender + no edge rewriter = collapse). Fail `seo.client_only_head`. (#3)
- **validate-no-orphans** — every route reachable from nav/footer within 2 clicks. Fail `routes.orphan`. (#55)
- **validate-error-pages** — `/404` returns 404 + branded; error boundary present. Fail `routes.error_page_missing`. (#6)

## Content & depth

- **validate-no-placeholder** — zero `lorem|TODO|\[placeholder\]|Untitled|Click here|Learn more` in shipped HTML. Fail `content.placeholder`. (#7, #8, #9)
- **validate-no-fabricated-people** — every named person (bio, testimonial author, team member, quote attribution) traces to a sourced fact in `_research.json`/`_citations.json`; no invented names, roles, or quotes. A real projectsites build ships this (`validate-no-fabricated-people.mjs`) — fabricated people are a correctness + legal/defamation risk. Fail `content.fabricated_person`. (#10, #54)
- **validate-word-count** — check required subject coverage per brief. Use word counts for review only. Fail `content.thin_page`. (#47, #48)
- **validate-homepage-sections** — homepage has ≥ 6 distinct `<section>`. Fail `content.homepage_thin`. (#49)
- **validate-faq** — when required, verify genuine visible answers and matching FAQPage markup. Never add filler. Fail `content.faq_missing`. (#53)
- **validate-hyperlinks** — unlinked email/phone in HTML = fail `links.unlinked_contact` (build-break); unlinked address/institution = warn. (#12, per `[[always]]`)
- **validate-keyphrase** — flag duplicated search intent for review and verify distinct page purposes. Fail `seo.cannibalization`. (#57)

## Assets & performance

- **validate-assets** — every internal asset ref resolves to a real file; favicons/webmanifest/OG present. Fail `assets.missing`. (#23, #25)
- **validate-image-formats** — AVIF-primary + srcset; no PNG > 200KB; LCP img has `fetchpriority`+preload. Fail `assets.unoptimized`. (#24, #27)
- **validate-no-cdn-hotlinks** — no hotlinked external images; all self-hosted/R2. Fail `assets.hotlink`. (#25)
- **validate-og-cards** — RAW-HTTP per route: `og:image` (+`twitter:image`) resolves to a real 1200×630 file < 200KB, and no two routes share the same OG image (per-route social card, not one shared default). Fail `assets.og_missing` / `assets.og_shared`. Generator HOW in `[[image-quality]]` § Programmatic OG cards. (#33)
- **perf-budget** — JS chunk ≤ 250KB gz; per-route asset budget. Fail `perf.budget_exceeded`. (#28)
- **validate-cls** — every img/embed has explicit dimensions or `aspect-ratio`. Fail `perf.cls_risk`. (#21)

## SEO / structured data

- **validate-jsonld** — JSON-LD per page, accurate types only, matches visible content. Check supported rich results separately. Fail `seo.jsonld_invalid` / `seo.jsonld_padded`. (#30)
- **validate-sitemap** — `sitemap.xml` content-true `lastmod` (not build-time); robots/humans/security.txt present + live-curl-checked. Fail `seo.sitemap_stale`. (#31, per `[[always]]`)
- **validate-internal-links** — verify relevant navigation and citations where required. Fail `seo.thin_linking`. (#32)

## Functionality, a11y, legal

- **validate-forms** — test Zod and server-side Turnstile rejection and acceptance on isolated fixtures. Prevent customer writes and delivery. Fail `forms.broken`. (#35)
- **validate-map** — contact/HQ page with an address renders a branded address-pointed map. Fail `func.map_missing`. (#36)
- **validate-email-auth** — sending domain SPF+DKIM+DMARC + RFC 8058 one-click unsubscribe for applicable lists. Fail `email.unauthenticated`. (#35)
- **validate-skip-link** — first focusable is the skip link → `#main-content`. Fail `a11y.skip_link_missing`. (#41)
- **validate-axe** — axe 0 violations at 6 breakpoints plus keyboard and manual review. Fail `a11y.axe_violation`. (#42)
- **validate-contrast** — WCAG AA normal text 4.5:1, large text and required UI boundaries 3:1. Fail `a11y.contrast`. (#43)
- **validate-legal** — `/privacy` + consent gate (if analytics) + `/accessibility` + `/terms` (if accounts/payments), footer-linked. Fail `legal.surface_missing`. (#44, #45)
- **validate-consent-gate** — analytics fires only post-opt-in. Fail `legal.no_consent_gate`. (#38, #45)

## Brand & visual

- **validate-brand** — brand colors/fonts applied; no unstyled/system-font sections. Fail `brand.unstyled`. (#22)
- **validate-secrets** — reject embedded credentials and missing server bindings without logging values. Fail `secrets.placeholder`. (#39)

## Orchestration

- Run artifact checks against `dist/`, HTTP checks against the built server and interaction checks in a browser. Test a broken fixture per validator.
- Aggregate redacted `{ validator, code, route, detail }` results. Block deployment on failed or missing required checks. Follow `[[conditional-ci-gates]]` locally or on an approved independent runner.

## See

- `[[website-completeness-checklist]]` — the 62 human-readable points these enforce
- `[[website-build-manifest]]` · `[[verification-loop]]` · `[[always]]` (§ validator references)
