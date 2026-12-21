---
name: "supreme-polish"
priority: 3
pack: "polish"
triggers:
  - "polish"
  - "100 ideas"
  - "audit"
  - "pixel perfect"
  - "meta perfect"
paths:
  - "org:website_build"
last_reviewed: 2026-12-21
superseded_by: null
---

# Supreme Polish + 100-Ideas Audit

Trigger a 100-point comprehensive audit and multi-agent polish sweep on the full project; fires ONLY on explicit polish phrases or `/supreme-polish` — never auto-re-fired.

## Trigger

- Phrase: `pixel ?perfect|meta ?perfect|polish (everything|the whole|all)|audit (the whole|the entire|everything)|100 (ideas|features|improvements|upgrades|enhancements)|make it (perfect|amazing|beautiful)|everything well[- ]integrated|commonly forgotten|every step`
- `monitor-orchestration.md` is the execution shell; this rule is the content brief.

## One bounded sweep

- Produce `_ideas-100.md` once. Screen candidates for relevance, authorization, risk and dependencies. Verify approved changes and record remaining decisions.
- Only an explicit request starts another sweep. Scores cannot authorize deployments or expand a read-only audit.
- If no eligible work remains, report the result and stop. Preserve blockers and deferred decisions in the audit.

## Output (ALL in one turn)

1. `_audit.md` — full surface inventory + gap analysis.
2. `_ideas-100.md` — exactly 100 ideas across 20 categories, each with rationale + effort + score 0-10.
3. Assign each eligible change to one owner through verification. Parallelize independent changes within approved capacity.
4. Build and verify changes per `verification-loop.md`. Deploy only within release authority and check the live result.
5. Updated `_ideas-100.md` with status: ✅ shipped | ⏸ proposed | 🚫 rejected w/ reason.
6. Record reusable findings and link supporting evidence. Apply shared policy edits within scope.

## Surface inventory (audit covers)

- Every `App.tsx` branch + generated static-site route.
- Every Hono mount under `/api/*`.
- `src/shared/*`, `src/data/*`, scripts, migrations.
- Unit + E2E test inventory.
- Configured integrations, including Better Auth, retained Clerk contracts, payments, delivery, telemetry and Cloudflare bindings.
- Meta-files: manifest, robots, sitemap, humans.txt, security.txt, llms.txt, browserconfig, favicons, OG cards, apple-touch-icon, JSON-LD per route.
- Perf budgets per route; a11y per breakpoint × 6.
- Brand, reading contrast, content quality, supported structured data and meaningful links.
- Secret names and environment coverage, deploy and rollback runbook freshness. Exclude secret values from artifacts.
- CLAUDE.md, SPEC.md, README, `docs/*`.

## 20 categories (5 ideas each = 100)

1. Visual polish + cinematic motion.
2. Typography + reading rhythm + `clamp()` fluid scales.
3. Accessibility under WCAG 2.2 AA. Check applicable A and AA criteria, including six new ones. Track the three new AAA criteria separately.
4. Perf + CWV (LCP/CLS/INP + asset budgets).
5. SEO and structured data matching the visible page. No minimum block count.
6. AI search / GEO (quotable answer, EEAT, llms.txt, citation arrays).
7. Applicable integrations and consent boundaries. Follow `payments.md` for Stripe defaults and explicitly requested Square support.
8. PWA installability, offline recovery and supported manifest capabilities.
9. Forms + trust (Turnstile `interaction-only` appearance + Managed widget-mode, Zod, error microcopy, success microcopy, server validation, idempotency).
10. Security (CSP Level 3 strict-dynamic + nonce, Trusted Types, security.txt, OWASP 2025, per `secret-provisioning.md`).
11. Verify configured telemetry with redacted test events. Check denied consent and ensure failures preserve core workflows.
12. Content polish (anti-slop per `copy-writing.md`, citations per `citations.md`, real-photo audit per `image-quality.md` + `timeline-authenticity.md`).
13. Hyperlink density per `always.md` (every email/phone/address/org/journal linked).
14. Microcopy (errors, empty, loading, success, tooltips, aria-labels).
15. i18n per `i18n-by-demographics.md`.
16. Review unique value and accurate local information before creating city, service, integration or comparison pages.
17. Conversion + CRO (sticky CTAs, scroll-progress, exit-intent, social proof, testimonials, urgency without dark patterns, `data-bcl-*`).
18. DX (CLAUDE.md freshness, SPEC.md coverage, `e2e/FEATURES.md`, unit-test coverage, build-validator coverage, type-safety).
19. Resilience (`error-recovery.md`, retry/backoff, idempotency, graceful degradation, rollback runbook, D1 Time Travel).
20. Brand (favicon set, OG 1200×630 BRANDED not scraped, apple-touch-icon, icon contrast per `logo-contrast.md`, color-scheme meta, dark-first audit, text-contrast per `text-contrast.md`).

## Idea scoring (0-10, review ≥7)

Average these three scores.

- **Risk** — 0=breaks shared infra · 5=isolated · 10=zero-risk.
- **Taste payoff** — 0=invisible · 5=nice · 10=demo-worthy.
- **Effort fit** — 0=days · 5=hours · 10=≤30min.

Scores ≥7 enter review. Scores from 5 to below 7 remain proposals. Reject lower scores with a reason. An average cannot override a safety or authorization gate.

## Parallel fan-out (after `_ideas-100.md`)

Group independent changes by shared files and dependencies. One owner handles each whole change including documentation. The following roles describe possible review areas.

- **Agent-A `meta-perfect`** — route titles, canonical URLs, social cards and applicable schema.
- **Agent-B `pwa-completeness`** — supported manifest entries, installability, offline navigation and recovery.
- **Agent-C `observability`** — configured server telemetry, consent checks and redaction.
- **Agent-D `a11y-sweep`** — axe at six breakpoints plus manual checks for contrast, keyboard, focus obstruction, dragging, targets, help, redundant entry and authentication. Score Focus Appearance separately at AAA.
- **Agent-E `performance-sweep`** — identify the actual LCP element, test priority changes, audit chunks and measure interaction latency.
- **Agent-F `content-polish`** — banned-word sweep + citation coverage + microcopy + hyperlink + alt-text + real-photo provenance.
- **Agent-G `conversion-cta`** — `data-bcl-*` + sticky CTA + scroll-progress + social proof + testimonials + booking-funnel friction.
- **Agent-H `security-hardening`** — CSP Level 3 nonce + Trusted Types + security.txt + Permissions-Policy + COOP/COEP/CORP + OWASP 2025.
- **Agent-I `dx-improvements`** — CLAUDE.md freshness + SPEC.md + `e2e/FEATURES.md` + unit-test gaps + build-validator additions.

## Self-critique filter (before shipping)

Reject ideas unrelated to the project goal and explain why.

Defer unresolved design choices, changes outside the authorized scope or work exceeding the approved budget. Record the exact decision needed.

## Rule-update mandate (SAME TURN)

Record reusable findings with evidence and scope in the owning rule or proposal. A missing optional capability alone does not establish a defect.

## Commonly-forgotten checklist

### Manifest + icons

- Check available screenshots against device form factors.
- Validate shortcuts against actual common tasks.
- Enable `share_target`, `file_handlers` and `protocol_handlers` only for implemented workflows. Validate incoming data and browser support.
- iOS splash images; `apple-touch-icon` 180×180.
- `favicon-16` / `favicon-32` + `.ico` + maskable.
- Check legacy tile assets only where supported by the product.

### Social + meta

- OG image 1200×630 BRANDED (≤100KB).
- Twitter Card meta.
- `<meta name="color-scheme">` and `<meta name="theme-color">` light + dark.

### Resource hints + critical path

- Limit preconnect to critical origins allowed by privacy policy.
- Preload only needed fonts with matching CORS settings.
- Restrict speculative navigation to safe routes and verify resource cost.
- Give the actual LCP image high priority where useful. Preload late-discovered resources only after checking duplicate requests.

### Discovery

- Verify HTTPS `/.well-known/security.txt`, Contact and Expires.
- `humans.txt`, `llms.txt` (DX-only, not build gate).
- Check crawler policies against the intended audience and access controls.
- Use accurate modification dates in sitemaps. Validate feeds when published.
- Hreflang per locale + x-default; canonical with custom hostname.

### Structured data

- Use [structured data guidelines](https://developers.google.com/search/docs/appearance/structured-data/sd-policies) to check every claim against visible content.
- Include FAQPage only for real visible questions and answers. Avoid promises of rich results or citation gains.
- Match authors, breadcrumbs, organization and business details to actual entities and navigation.
- Select Service, Product or BlogPosting based on the page.
- Google retired its [sitelinks search box](https://developers.google.com/search/blog/2024/10/sitelinks-search-box). Remove that SearchAction requirement from audits.
- Include image ownership and license metadata only when verified.

### PWA + offline

- Test service worker upgrades and recovery. Limit cache cleanup to obsolete caches owned by this app.
- Verify offline fallback and install behavior on supported platforms.
- Push permission UX — deferred ask, not on-load.

### Error boundaries

- Check client recovery and approved error reporting without exposing sensitive state.
- Server error boundary + Sentry + structured JSON + requestId.

### User-preference media queries

- `prefers-reduced-motion` on every animation.
- `prefers-color-scheme` dark + light; `prefers-contrast: more`.
- `forced-colors: active` (Windows High Contrast); print stylesheet.

### Discovery extras

- RSS auto-discovery `<link rel="alternate">`.
- OpenSearch description doc; Webmentions endpoint (optional).
- Feed for podcasts/audio.

### Compliance

- Structured data testing (Google Rich Results + Schema.org Validator).
- Accessibility statement page.
- Review consent behavior against applicable jurisdictions, technologies and purposes. Verify controls before and after consent.
- Verify applicable data access, export and deletion workflows with synthetic identities.
- Vendor list page if third parties.

## Hard gates (fail run if missed)

- `_audit.md` exists.
- `_ideas-100.md` exists with exactly 100 entries, each scored 0-10.
- Each eligible change has verification evidence. Identify blocked, deferred and unauthorized items separately.
- Record applicable hard gates from `always.md` with evidence and explain exclusions.
- Record reusable findings and their owners. Distinguish a completed audit from a verified release.
