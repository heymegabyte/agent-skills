---
last_reviewed: 2026-12-21
superseded_by: null
name: "quality-metrics"
priority: 2
pack: "testing"
triggers:
  - "lighthouse"
  - "perf"
  - "quality"
---

# Quality Thresholds

Use these thresholds to evaluate release evidence and identify checks that still need a real measurement.

## Readability

- Flesch ≥ 60
- Sentences ≤ 25 words
- Paragraphs ≤ 150 words

## Performance

- **Core Web Vitals — house cinematic targets per `_kernel/standards.md#cwv`** (LCP ≤2.0s · CLS ≤0.05 · INP ≤100ms; INP >200ms = fail). Phase-debug: LCP 4-phase (TTFB→load-delay→load-time→render-delay), INP 3-phase (input-delay→processing→presentation). Report field p75 separately for mobile and desktop. Mark missing field data unknown. Lighthouse lab scores cannot establish field INP.
- Worker CPU ≤50ms p99 house budget. Respect tighter plan and trigger limits. Measure CPU separately from elapsed time.
- For INP diagnosis, inspect long animation frames when supported and correlate attribution with interaction timing.
- Feature-detect experimental soft navigation metrics. Report SPA route diagnostics separately from page-level Core Web Vitals.

## Budgets

- JS ≤ 200KB gz total/route; no single chunk > 250KB gz (code-split React.lazy + manualChunks)
- CSS ≤ 50KB gz
- Fonts ≤ 100KB woff2 preload + unicode-range subset
- Images: use-based, not per-image cap (icons 5–50KB · cards 40–120KB · content 80–250KB · hero 250–500KB · fullscreen 400–900KB when justified). Page budget: <1MB above-fold, <2MB total.
- Photos → AVIF primary with WebP or JPEG fallback. Compare encoded size and visual fidelity for each asset.
- Exclude JPEG XL from the default delivery profile.
- og-image 1200×630 ≤ 100KB BRANDED CARD (not raw photo)
- apple-touch-icon 180×180 mandatory
- WebSocket payload up to 32 MiB (CF Workers + DOs, 2025-10-25)
- JSRPC payload up to 32 MiB

## A11y

- Require zero axe-core violations. Review incomplete results and document manual findings separately.
- Lighthouse accessibility, SEO and best practices ≥95 each. Performance ≥90.
- Text contrast ≥4.5:1 house floor. Check essential component boundaries and graphics at ≥3:1.
- Use at least 24×24 CSS px for targets by default. WCAG 2.2 SC 2.5.8 also defines spacing and other exceptions.
- Keep focus visible around sticky headers and footers. SC 2.4.11 (AA) prohibits complete obscuration by author content.
- **Manual review REQUIRED** per `_kernel/standards.md#wcag22`. Include keyboard, screen reader, zoom, reflow, dragging alternatives, authentication and recovery across complete workflows.

## Code

- Functions ≤ 50 lines
- Cyclomatic ≤ 10
- Params ≤ 3

## Security

### Required headers

- HSTS
- CSP Level 3 (strict-dynamic + per-response random nonce, never reused)
- Trusted Types (DOM-XSS prevention)
- X-Content-Type-Options
- X-Frame-Options
- Referrer-Policy
- Permissions-Policy
- COOP
- COEP
- CORP

### Remove

- X-XSS-Protection
- Expect-CT
- HPKP

### Cookies + integrity

- Use `Partitioned` for embedded cookies scoped to a top-level site. Require `Secure` and use `SameSite=None` for cross-site delivery. Test blocked cookies and independent sessions across sites.
- Require SHA-384 SRI for external scripts and stylesheets including dynamic loads. Pin immutable bytes, use `crossorigin="anonymous"` and verify the CORS response. Test rejection on integrity mismatch.
- Emit CSP `report-to` with a matching Reporting-Endpoints group and retain `report-uri` for compatibility. Verify receipt and redact sensitive URLs.

## SEO strict

- Title 50–60 chars HARD. Title, description and density limits are editorial gates. Search engines may rewrite or truncate previews.
- Meta desc 120-156 chars HARD
- Keyphrase 0.5-3%
- JSON-LD per page per `_kernel/standards.md#jsonld` (WebPage floor; add Organization/BreadcrumbList/FAQPage/Person/Product/Service only for real on-page entities; FAQPage only for real Q&A — never pad)
- Exactly 1 H1 in HTML shell (prerender, NOT script-injected)
- Every internal asset ref resolves to real file in build output
- `sitemap.xml` every `<url>` has a verified `<lastmod>` for the last significant content change.
- Canonical uses custom hostname when `primary_hostname` set
- `color-scheme` meta present
- JSON-LD claims must match visible content (don't lie via schema)
- Person + `sameAs` on author pages when there's a real author bio
- BreadcrumbList on multi-level routes (≥2 segments deep)

## Animation

- transform/opacity only
- `prefers-reduced-motion` on all
- `will-change` sparingly
- Feature-detect scroll timelines, preserve static content on fallback and profile rendering under load.

## CSS

- Cascade layers (`@layer reset, base, components, utilities`)
- Container queries for components (Baseline Widely Available 2025)
- `:has()` for parent selection (Baseline Newly Available)
- Native nesting
- Use `document.startViewTransition()` for SPA updates and `@view-transition { navigation: auto }` in both documents for same-origin navigations. Keep navigation usable without transitions.
- Feature-detect anchor positioning and test fallback placement at viewport edges.
- Popover API (Baseline Newly Available)
