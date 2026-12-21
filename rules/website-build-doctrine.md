---
name: "website-build-doctrine"
priority: 2
pack: "website-build"
triggers:
  - "build website"
  - "make a website"
  - "build site"
  - "rebuild"
  - "make site"
paths:
  - "org:website_build"
last_reviewed: 2026-12-21
superseded_by: null
---

# Website Build Doctrine

Run every phase from -1 through 8. Use `[[website-build-manifest]]` as the acceptance checklist for page, site, cinematic, architecture and quality gates.

## Phase -1 — Competitor Research (gate -1)

Follow `competitor-research.md` for route scoring and synthesis.

- Identify top 5-10 audience-comparable sites (peer nonprofits same NTEE / Google Maps+Yelp top-10 local / SimilarWeb+G2 SaaS / Awwwards portfolio).
- Crawl permitted routes with Cloudflare Browser Run, capture copy and screenshots at 1920×1080 and 390×844, and check Wayback snapshots from one and three years ago.
- Score visual polish, information architecture, copy, conversion, SEO and AI search, performance, accessibility, trust, AI features and distinctiveness out of ten each (100 total).
- Persist `_competitors/{domain}/` + `_competitor_aggregate.json` + `_competitor_directives.md` + `_competitor_inspiration.md` + `_competitor_gaps.md`.
- Require ≥15% improvement on every dimension and at least three shipped gaps. Apply the stricter normalized point test in Phase 6.

## Phase -0.5 — Predictive Scope-Lock (before Phase 0)

Write `_prediction.md` before Phase 0. Map every source route to its target pages and list features, states, cinematic motion, brand, asymmetry, typography, AI surfaces and production gates. Apply `[[predictive-completeness]]` and `#predict`. Have `completeness-checker` verify this scope within the user's authorization.

## Phase 0 — Context Saturation BEFORE Any Code

Before coding, cloning or scaffolding, research all relevant permitted public sources in parallel per `monitor-orchestration.md` and `thin-source-amplification.md`. Record unavailable evidence and minimize personal data.

- **Owned** — official site (deep crawl per `source-site-enhancement.md` § Phase 1), subdomains, X/IG/FB/LinkedIn/TikTok/YouTube, app stores, podcasts, RSS.
- **Search** — Google + Bing top-50 for `{name}`, `{name}+{city}`, `+reviews`, `+complaints`, `+founder`, `+history`, `+lawsuit`, `+press release`.
- **Archives** — Wayback (3+ snapshots), archive.today, archive.ph.
- **Registries** — Sec of State, BBB, Charity Navigator + Form 990, GuideStar/Candid, FCC + SEC EDGAR, Google Places + Yelp + Foursquare, Apple Maps + OSM.
  - For Places API (New), prefer IDs-only or Essentials fields by mask. Verify current per-SKU allowances and the highest requested billing tier.
- **Press** — Google News, local newspaper archives (Newspapers.com, NewsBank, Chronicling America pre-1963), trade pubs, podcast appearances.
- **People** — founder LinkedIn + Twitter + GitHub + personal blog + podcast guesting + court records + Chamber of Commerce.
- **Reviews** — Google + Yelp + Trustpilot + Reddit + HN + Indeed + Glassdoor. Analyze sentiment for the top 100 eligible reviews via Workers AI.
- **Visual** — inventory permitted images, logos, brand colors from visual analysis, Wayback galleries and signage. Verify reuse rights before publication.
- **Financial** — pricing pages, fee schedules, tiers, annual reports, 10-Ks, 990s.
- **Compliance** — state license registries, professional boards, OSHA records, health-dept inspections, court records.
- **Demographics** — use ACS B16001 for residents age five and older. At ≥10% for one additional home language, check service area, organization type and bilingual staffing per `i18n-by-demographics.md` before generating mirrors.

Save `_research.json`, `_brand.json`, `_assets.json`, `_confirmations.json` and `_citations.json` per `15-site-generation`. Attach `Conf<T>` per `citations.md`. Resolve material gaps with the user before dependent work, including staff languages, donor permission, business contacts, licenses, dates, names and amounts.

## Phase 1 — Template First, Template Always

- Clone `github.com/HeyMegabyte/template.projectsites.dev`. Check the current revision for the historical shared SPA head and five missing favicons.
- Fetch raw HTML for every route. Require unique server titles, descriptions and route canonicals with `validate-ssr-head` and `validate-route-metadata` per `[[build-validators-manifest]]`.
- Repair shared metadata with prerendering or edge `HTMLRewriter` backed by `getMeta(pathname)` in `src/seo/routes.ts`. Google can render JavaScript, but initial HTML must work for crawlers without it.
- Verify every referenced icon resolves. Generate missing icons from `_brand.json` or commit defaults.
- Return patterns useful in two or more future builds the same turn. Put shared components and libraries in `@theme.tools` per `[[theme-tools-canonical-components]]` and wire the template to consume them.
- Keep template composition in `src/components/sections/`, `src/hooks/`, `src/schemas/`, `src/lib/`, `src/workflows/` and `src/motion/`. Use `scripts/validators/`, `prompts/` and JSON section catalogs for build inputs.
- Document each contribution in the README with a one-line example. Commit and push to main per `brian-preferences.md`.

## Phase 2 — Maximalist Page Enrichment

Pre-score every candidate with AI vision. Ship scores ≥8/10 until another section would dilute the page. Use genuine evidence for every claim.

- Combine kinetic hero typography and a View Transitions entrance with a 40–60 word quotable answer per `copy-writing.md`.
- Offer an accessible accordion with at least five genuine FAQs. Match `FAQPage` JSON-LD to visible answers.
- Verify trust-strip logos, awards, licenses and testimonials. Display LinkedIn verification badges only with evidence.
- Pair live API metrics and `<app-rolling-counter>` stats with sourced data per `cinematic-ui-patterns.md`.
- Compare features in a bento layout and pricing tiers in a readable table. Add a calculator or quote estimator.
- Show real comparisons through `<app-before-after-slider>`. Use authentic timeline photos per `timeline-authenticity.md`.
- Explain the 12-step process and offer a three-minute podcast, a 60-second Veo narrative and an interactive map with narrated points of interest.
- Surface the latest three posts and a PDF resource library per `thin-source-amplification.md` Phase 9.
- Offer text, voice and photo contact options and Listmonk double opt-in for newsletters.
- Include a donor or partner wall, press coverage, a “What we can’t fix” disclosure and live uptime and recent activity.
- Keep phone, directions and hours accessible in a local-business sticky bar.

## Phase 3 — Swap-Out Authority (delta > 20% → replace)

- Replace any section scoring <8/10 in visual review, feeling generic, trailing benchmarks by >20% or containing filler.
- Archive it in `template.projectsites.dev/sections/_archived/` with a `# Why replaced` note. Run the `supreme-polish.md` 100-ideas audit after each replacement.

## Phase 4 — AI-Native Spiral

### Audio + voice

- Use VoiceKit as the primary provider for three-minute page podcasts, chaptered narration and phone agents. Check capability, voice rights, cost, available credits and approval before dispatch. A preview cannot confirm delivery.
- For local narration only, use `piper-local` when the engine and chosen voice are provisioned, tested and licensed for the intended use. Follow the `voicekit-orchestration` skill and [package preferences](package-preference-registry.md). Otherwise retain text access and report unavailable audio.
- Keep playback opt-in and provide [equivalent text](https://www.w3.org/WAI/WCAG22/Understanding/audio-only-and-video-only-prerecorded.html). Verify published audio, transcript accuracy and keyboard controls.
- Verify the phone integration with Twilio or LiveKit separately. Index only approved transcripts from VoiceKit, Deepgram or a supported Whisper model. Apply the source access and retention rules to search results.

### Video

- Edit 7–8 eight-second Veo clips into a 60-second narrative with transitions and narration. Time the final cut explicitly.
- Pair an eight-second Veo 3.1 hero loop with a static `<picture>` fallback, reduced motion and a pause control.
- Record consent for synthetic testimonial readings in `_confirmations.json`. Disclose the AI voice and provide transcripts and captions.

### Maps + spatial

- Ground map pins in verified data and provide equivalent details in an accessible list.
- Pair WebXR overlays with 360° photos. Use authorized Wayback and Street View imagery for historical comparisons.

### Multimodal

- Offer editable photo or voice autofill alongside typed forms. Confirm consequential CopilotKit tool calls.
- Pair `@cf/baai/bge-large-en-v1.5` with 1,024-dimensional Vectorize embeddings. Keep English inputs within 512 tokens.

### Personalization

- Adapt heroes to permitted referrer, time and locale signals. Localize copy per `i18n-by-demographics.md`.
- Let returning visitors opt into resuming a prior page via an opaque cookie and D1. Keep sensitive history off shared screens.

### Generative

- Draft weekly posts from research seeds through Workflows. Publish verified content under existing authorization.
- Generate case studies from approved D1 events and opt-in PDFs from visitor-provided name, city and interests.

### Perf + UX

- Return HTTP 404 for missing pages. Use fuzzy matching for suggested links alongside a homepage link. Redirect only verified replacements.
- Use on-device navigation predictions to prefetch safe public pages within the visitor’s data budget.

### Delightful

- Keep audio opt-in. Let the Konami sequence trigger a 30-second AI brand theme after consent.
- Offer visitor-selected CSS themes, seasonal hero variants and confetti when live D1 data confirms a donation goal. Honor reduced motion.
- Consider Christian holidays, Diwali, Eid, Lunar New Year and Pride. Apply `extra-mile.md` self-critique to every candidate.

## Phase 5 — Agent Swarm Parallelism

Dispatch 3–7 independent page assignments together per `monitor-orchestration.md`. Give each a 100–300 word brief, one owner per change and a summary limit of 200 words.

- **Agent-A** content-writer → copy, FAQ, microcopy, alt
- **Agent-B** visual-qa → screenshot + AI vision score
- **Agent-C** seo-auditor → title/meta/JSON-LD/OG
- **Agent-D** accessibility-auditor → axe 6bp + WCAG 2.2 manual
- **Agent-E** performance-profiler → Lighthouse + bundle + LoAF INP
- **Agent-F** media-orchestrator → images (Sharp triplets), video (Veo 3.1), audio (TTS)
- **Agent-G** motion-choreographer → View Transitions + scroll-driven + `@starting-style`

## Phase 6 — Continuous "What Else" Loop

- After each section, page, site and build, evaluate the next addition, return reusable patterns and rescore competitors.
- Require every gate below. Never cap a target to claim a pass.
  - **(a) Competitor-beat gate** — normalize each dimension to 0–100. Beat each `_competitor_aggregate.json` maximum by ≥15 points across all ten dimensions. A maximum above 85 makes the target impossible. Record the conflict and request a rubric decision before continuing that comparison.
  - **(b) Directives shipped** — cite implementation for every `_competitor_directives.md` entry, match or surpass competitors’ AI features and ship ≥3 `_competitor_gaps.md` entries.
  - **(c) AI-vision head-to-head** — score ≥8/10 and beat each competitor’s same-route screenshot at six viewports.
  - **(d)** The `supreme-polish.md` 100-ideas audit finds no actionable improvement.
  - **(e)** Self-critique rejects every remaining candidate.
  - **(f)** Brian says "ship it."
- Log every iteration in `_competitor_loop_log.ndjson` with our score, competitor maximum per dimension and gate verdict.

## Phase 7 — Token Discipline

- Preserve the deterministic skill order in `prompt-cache.md`. Give subagents 100–300 words per brief.
- For site content drafts, check current Workers AI quota and pricing for multimodal `@cf/meta/llama-4-scout-17b-16e-instruct` before use.
- Follow `agent-provider-policy.md` and `model-routing.md` for architecture, build, route polish, visual review, formatting, changelogs and completeness checks. Apply configured Sonnet build and Haiku support tiers only where assigned.
- Estimate costs from current rates, usage and entitlements. Avoid speculative builds.

## Phase 8 — Christ-like Ethos

- Prioritize visitors, especially underserved communities. Defer features driven only by engineering curiosity.
- Apply `14-independent-idea-engine` principles on disability employment, spiritual technology research and the 99% wealth donation ethos.
- Check accessibility, language needs, dignity and freedom from dark patterns. Run the `always.md` ethics and harm review before shipping.

## Operational Invocation

Run Phases -1 and -0.5 first. Apply Phases 7 and 8 throughout. Dispatch independent work in parallel within each stage.

1. Research in Phase 0 with 3–5 agents. Assign one owner to clone and augment the template in Phase 1.
2. Enrich and replace sections in Phases 2–3 with 5–7 agents per page. Assign 3–5 agents to Phase 4 candidates.
3. Verify with at least five auditors in Phase 5 per `verification-loop.md`. Repeat Phase 6 until every gate passes.

Require all 62 checks in `website-completeness-checklist.md`. Deploy and verify live end-to-end journeys per `verification-loop.md` before declaring completion.
