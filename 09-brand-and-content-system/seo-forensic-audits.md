---
name: "SEO Forensic Audits"
description: "Diagnostic (not authoring) SEO: backlink-profile audit + toxic-link triage, competitor keyword-gap with weighted opportunity scoring, organic traffic-drop root-cause diagnosis, and impact-graded site-health triage. Tool-agnostic (Ahrefs MCP or PostHog+Search Console). Absorbed from rampstackco/claude-skills."
updated: "2026-10-10"
always-load: false
---

# SEO Forensic Audits

Our existing SEO skills are **authoring/optimization** (`seo-and-keywords`, `ai-search-geo`, `per-route-metadata`, `local-seo`, `pseo-templates`). This is the missing **forensic** half — diagnose an existing property. Dimensions are tool-agnostic: wire to Ahrefs MCP if available, else PostHog + Google Search Console.

**Iron rule:** never fabricate, estimate, or interpolate a metric to complete a deliverable. State the data gap instead.

## Orchestration — 6 phases

1. **Scope & baseline** → 1-page charter (in/out of scope, goal, stakeholders).
2. **Gather** → pull backlink/keyword/traffic data + GSC + analytics + logs; document data-freshness per pull.
3. **Run sub-audits** → site-health → backlink → keyword-gap → content-gap → traffic-diagnosis.
4. **Synthesize** → *"A list of 200 issues is not an audit. A short list of themes is."*
5. **Prioritize** → impact/effort matrix: quick wins / strategic plays / maintenance / avoid.
6. **Deliver** → exec summary + themes + appendix + **90-day roadmap** + methodology.

## Backlink audit (we had zero coverage)

Score 5 dimensions: referring-domain quality (DR distribution, topical relevance, geo, age) · link velocity (new/lost/mo, net trend) · anchor distribution (branded/naked/generic/exact/partial) · link types (dofollow vs nofollow, editorial vs directory, in-content vs footer) · competitive gap (domains linking to competitors but not us).

- **Portfolio health benchmark:** 80%+ keep · 5–15% review · <5% toxic. Over 20% toxic = structural problem.
- **Disavow is a last resort** — only on algorithmic devaluation, manual action, clear negative-SEO, or acquisition due-diligence. **Outreach first:** find contact → request removal → wait 14 days → follow up → disavow only after **30 days** non-response. Domain-level disavow when broadly suspect; URL-level for a single bad page on a legit site.
- Deliverable: disavow-ready toxic list + reclamation list (with contact paths) + "top 50 domains linking to competitors but not us."

## Keyword-gap audit — weighted opportunity score (copy-paste)

Gap matrix: Pure Gap (competitor top-10, we don't / past p3) · Shared · Unique · Untouched. Score each keyword 0–100:

| Factor | Weight |
|---|---|
| Business relevance | 30% |
| Search volume | 20% |
| Intent match | 20% |
| Difficulty (KD inverted) | 15% |
| Position potential (realistic top-3 in 6mo) | 15% |

Bands: **80–100** plan this quarter · **60–79** within 6 months · **40–59** watch · **<40** park/drop.

## Traffic-drop diagnosis — 5 layers + symptom→cause

Sequential: (1) confirm it's real (rule out bot/seasonality/tracking) → (2) localize (geo/device/section/query) → (3) page-level (rank/SERP/CTR/index) → (4) technical → (5) external (algo update/competitor). Decision tree:

| Signal | Suspected cause |
|---|---|
| Single geography dropped | Local algo / hreflang misconfig |
| Mobile only | Usability or speed regression |
| One content section | Topical algo update / quality |
| Branded queries down | Site-level (outage, reputation, penalty) |
| Non-branded down | Algorithmic ranking problem |
| Sitewide | Penalty / technical break / major algo shift |

Pairs with PostHog + Sentry: a Core Web Vitals regression or deploy error often *is* the "mobile-only" / "sitewide" cause.

## Site-health triage — impact-graded, not crawler labels

Crawler "critical/warning/notice" is insufficient. Grade on 3 axes: traffic-impact tier (T1 = top 10% traffic / T2 / T3) × mechanism grade (HIGH/MED/LOW by real ranking movement) × effort (S/M/L) → **P0–P3 or Park**. Ship a triage doc + backlog with issue/URLs/fix/effort/impact/owner.

## When NOT to use

- A brand-new site with no backlink/traffic history — there's nothing to diagnose; use the authoring skills.
- Fabricating any number to fill a template — hard stop; report the gap.

## See

- `09-brand-and-content-system/seo-and-keywords.md` + `ai-search-geo.md` (authoring side) · `13-observability-and-growth/analytics-configuration.md` (PostHog/GSC wiring) · `03-planning-and-research/competitive-analysis.md`.
- Source: [rampstackco/claude-skills](https://github.com/rampstackco/claude-skills) (seo-audit-orchestration, seo-backlink-audit, seo-keyword-gap-audit, seo-traffic-diagnosis).
