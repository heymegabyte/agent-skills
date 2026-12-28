# Template.projectsites.dev — 100 Lightning-Build Upgrades

Canonical roadmap for `heymegabyte/template.projectsites.dev` (and the `apps/builder` pipeline).

**Goal** — evaluate a ≤90s target on a fixed 14-page fixture. These 100 proposals are experiments. Record tool versions, cold and warm baselines, p50 and p95 durations, failures and cost before adoption.

Brian (2026-05-11): *"Come up with 100 ideas + recommendations + upgrades on how to improve heymegabyte/template.projectsites.dev and then integrate them so that we can achieve lightning quick website builds."*

## 1 · Build & Bundle Speed (1-10)

1. **Runtime comparison** — benchmark the approved Node and Bun versions against the same dependency graph.
2. **Prebuilt template shell** — verify source revision and archive digest before extracting into an isolated workspace.
3. **Preview server** — measure Vite startup separately from production builds.
4. **CSS processing** — compare supported Lightning CSS and Tailwind configurations with visual tests.
5. **JSX transform** — check plugin compatibility before measuring startup.
6. **Vendor chunks** — compare repeat navigation and invalidation across releases.
7. **Parallel type checks** — require successful builds and type checks before release.
8. **Persistent cache** — scope by tenant, platform, toolchain, configuration and input digests. Validate restored artifacts.
9. **CSS removal** — exercise dynamically generated classes and interactive states.
10. **Transport** — inspect negotiated protocol, content encoding and transfer size on real clients.

## 2 · Block Library Composability (11-20)

11. **Codegen `<HomepageRenderer>`** — derive from `blocksManifest.schema.json`; adding a block is one PR, no main-renderer edit.
12. **Storybook-equivalent block gallery** — `npm run blocks` opens gallery of all 50 blocks with hot props editing.
13. **Zod-validated block props** — every block exports `Schema = z.object({...})`; runtime validates at mount; compile-time via `z.infer`.
14. **`<link rel="modulepreload">`** — per-block preload hints in HTML head from `blocksManifest.json`; cuts INP for below-fold blocks.
15. **Named View Transitions per block** — `view-transition-name: block-<slug>` enables smooth swaps on AI regen.
16. **Block manifest version pinning** — `block.version: 'v1.2.0'`; rollback by changing one string.
17. **Per-block dependency graph** — `block.deps: ['hls.js','@mapbox/mapbox-gl']`; only present blocks pull deps; cuts vendor chunks 40-60%.
18. **Per-block error boundary** — one bad block can't kill homepage; renders "block unavailable" + reports to Sentry.
19. **A/B variants baked in** — `props.variant: 'A'|'B'`; PostHog feature flags pick winner.
20. **Edit-mode overlay** — `?edit=1` shows block name + props badge; one-click "regenerate this block" via builder API.

## 3 · Data Pipeline (21-30)

21. **Research JSON v2 schema** — single source of truth per page (copy + citations + media + meta + JSON-LD); no cross-file imports.
22. **Citations injected in research phase** — research agent writes `_citations.json` per page; assembly just consumes.
23. **`Conf<T>` confidence wrapper required** — every numeric field is `{value: T, conf: 0-1, sources: string[]}`; <0.7 confidence blocks deploy.
24. **Source fidelity** — require every approved route to resolve or have a documented disposition.
25. **DTCG-compliant brand tokens** — brand extraction writes W3C Design Token Format JSON via Style Dictionary; fuels CSS vars + Tailwind theme.
26. **Auto 9-stop OKLCH palette** — single brand hex → `--c-50…--c-950` with perceptually uniform spacing; ships as `colors.css`.
27. **Per-page references file auto-generated** — `_citations.json[<slug>]` → `src/data/citations/<slug>.ts`; codegen, no manual write.
28. **Per-page `_meta.json`** — title/desc/og/twitter/jsonLd pre-computed at research time; renderer just reads.
29. **JSON-LD scaffold per page-type** — `homepage|services|about|team|contact|blog|faq` each get canonical JSON-LD template filled from research.
30. **Wayback Machine fallback** — when live source 404s, fetch oldest healthy capture; critical for rebuilding dead sites.

## 4 · Media Pipeline (31-40)

31. **Parallel generation** — queue approved slots within provider quotas and budget. Measure elapsed time and retry costs.
32. **Pre-warm OG image cache** — Worker cron daily refreshes OG cards; CDN serves from cache.
33. **Logo→favicon pipeline** — Ideogram v3 for logo → `sharp` emits 16+ favicon variants (all sizes, maskable, monochrome, splash).
34. **Image transforms** — use configured Cloudflare Images variants or bindings. Verify output dimensions, content type and cost.
35. **Responsive images** — compare AVIF and WebP with fallback at equivalent visual quality.
36. **Topic-matched Pexels** — per-page topic → Pexels search → top result; fallback when AI image fails relevance gate.
37. **Veo 3.1 b-roll for hero-video-loop** — 12s loop from `videoBrief`; AV1 + H.264 dual encode.
38. **NotebookLM podcast parallel** — per-site podcast runs alongside image gen, not after; cuts critical path 8min.
39. **Contextual alternatives** — describe informative images in context, name the action of functional images and use `alt=""` for purely decorative images. Verify the rendered accessible name.
40. **Image relevance** — require a documented subscription review score ≥8/10 for the intended slot. Retry up to three approved rounds. Missing evidence or a low final score leaves the gate open.

## 5 · SEO Automation (41-50)

41. **Per-route metadata validator** — `validate-route-metadata.mjs` checks all 28 required fields; fails build on missing.
42. **JSON-LD validator per page type** — schema.org-aware; catches malformed Organization/LocalBusiness/Article/FAQPage.
43. **Sitemap dates** — derive `lastmod` from significant content changes. Omit uncertain dates.
44. **Robots.txt per-site tuned** — block AI crawlers on opt-out; allow GoogleBot + Bingbot + DuckDuckBot always.
45. **Canonical URLs from custom hostname** — swap `*.projectsites.dev` for actual domain at build; never ship `workers.dev` canonicals.
46. **Hreflang alternates** — multi-locale sites get `<link rel="alternate" hreflang>` pairs auto-emitted.
47. **Organization JSON-LD from NAP** — name/address/phone → full schema.org Organization with sameAs social handles.
48. **Answer quality** — lead with the useful answer. Measure user outcomes without promising citations.
49. **Internal-linking auto-inject** — ≥2 internal links per page at assembly time via entity recognition.
50. **`/humans.txt` + `/.well-known/security.txt`** — auto-emitted, links to GitHub repo + contact email.

## 6 · PWA Auto-Scaffold (51-60)

51. **`site.webmanifest` auto-built** — name/short_name/description/icons/screenshots/shortcuts from brand JSON; no hand-edits.
52. **Service worker** — cache only approved public resources. Exclude personal responses and test upgrade, logout and offline recovery.
53. **Maskable icons** — verify the circular safe area in previews. Test monochrome assets separately.
54. **Screenshot capture in build** — Playwright headless 1280×720 + 412×915 for top 4 routes → `/screenshots/{wide,narrow}-<route>.png`.
55. **Branded `offline.html`** — inline CSS + base64 logo; ≤30KB; matches site theme.
56. **Update-toast component** — `workbox-window` waiting event → "New version — Refresh / Dismiss" toast.
57. **Custom A2HS install banner** — Chrome `beforeinstallprompt` captured + delayed 30s; brand-styled.
58. **Push notification opt-in scaffold** — gated, user-initiated only; never auto-prompt.
59. **Background sync** — feature-detect periodic sync and refresh on foreground navigation when stale.
60. **iOS splash screens** — sharp emits Apple-specific splash images (10 sizes for every iPhone+iPad).

## 7 · Deploy & Runtime (61-70)

61. **Release recovery** — verify deployment authority and test rollback against current data and bindings.
62. **Independent deployments** — require one release owner per site and cap concurrency by measured limits.
63. **Per-site Worker subdomain** — `<slug>.projectsites.dev` auto-routed via wildcard cert; custom hostnames overlay later.
64. **D1 migrations** — test versioned changes on fixtures and verify the target before authorized application.
65. **Object retention** — exclude current, rollback and protected assets from automated deletion.
66. **`/health` endpoint mandatory** — returns `{status, version, timestamp, bindings}`; uptime checks hit this.
67. **Sentry release tagging** — `SENTRY_RELEASE=$(git rev-parse HEAD)` on every deploy; source-map upload via `sentry-cli`.
68. **Bot protection** — test legitimate clients and monitor false positives before rollout.
69. **Hyperdrive for Postgres-backed** — when site uses Postgres, Hyperdrive cuts query latency 8×.
70. **AI Gateway** — use approved product traffic only. Exclude local subscription CLIs and private responses from shared caching.

## 8 · Quality Gates Parallelism (71-80)

71. **Parallel checks** — isolate independent validators and wait for every outcome.
72. **Cache validity** — bind evidence to exact tools, inputs, policy and environment. Repeat live checks.
73. **Consolidated report** — fail incomplete mandatory checks. Track failures, skips and missing artifacts.
74. **Lighthouse CI** — require performance ≥90 and accessibility, SEO and best practices ≥95. Exercise all six browser widths separately.
75. **Locator repair** — reproduce failures before accepting selector updates. Retain the original assertion.
76. **Visual differences** — compare reviewed baselines and equivalent rendering environments.
77. **Accessibility** — require zero axe violations and manual keyboard, screen reader and zoom checks.
78. **Yoast SEO score gate** — GREEN required for title, meta, keyphrase density, internal links, transition words.
79. **Brand-consistency validator** — logos match SVG/PNG variants, colors hit brand hex, fonts load woff2 first.
80. **Citation validator on every claim** — grep `\d+%|\$\d+[MBK]|\d+x` against `_citations.json`; fail on unsourced.

## 9 · AI Generation Speed (81-90)

81. **Prompt caching** — use eligible stable prefixes and measure actual usage and charges.
82. **Streaming artifacts** — show progress only. Validate the entire envelope before writes or builds.
83. **Parallel pages** — bound concurrency and measure end-to-end time including retries.
84. **Differential regeneration** — only rebuild changed pages on iteration N+1; track `_iteration_log.json` diffs.
85. **Background research** — start only from an authorized brief and preserve its privacy boundaries.
86. **Pre-warm common research in KV** — BLS volunteer data, USDA food insecurity, Charity Navigator EIN lookups cached 7d.
87. **Scope review caches** — key by tenant, image hash, page context, placement, reviewer, rubric and prompt version. Invalidate on changes and reassess alternative text per use.
88. **Token substitution** — encode verified public data for each output context.
89. **Model selection** — follow current routing policy and compare equivalent quality.
90. **Cost-budget guard rails** — estimate before run, abort if >$X; default $2-5 per full 14-page emit.

## 10 · Distribution & Observability (91-100)

91. **Auto-provision GA4+GTM+PostHog+Sentry** — `provision-analytics.sh` at end-of-scaffold; zero manual dashboard work.
92. **Auto Sentry release** — `sentry-cli releases new` + sourcemaps upload + finalize on deploy.
93. **Mail** — separate SES transactional delivery and opt-in Listmonk campaigns.
94. **CSP report-uri** — per site, `/csp-report` endpoint logs to D1; alerts on spike.
95. **Stripe webhook scaffold** — idempotent receiver, signature verification, Inngest fan-out; ships in template.
96. **Status page auto-register** — site added to `statushub.megabyte.space` on first deploy.
97. **Search Console** — submit an authorized sitemap and verify indexing separately.
98. **Auto-submit to Bing Webmaster Tools** — same as #97 for Bing.
99. **Schema.org Markup Validator** — runs `validator.schema.org` against live URL post-deploy; warnings logged, errors fail build.
100. **Name checks** — report public availability. Purchases, registrations and reservations require separate authority.

## First experiments

Compare 81, 83, 31, 82, 84, 71, 2, 88, 89 and 33 independently. Rerun the combined configuration against the same fixture and quality gates. Overlapping steps cannot be added together as time savings. Keep a fallback for regressions.

## Integration roadmap (phased)

- **Phase 1 (speed wins, ship first)** — 81, 83, 31, 82, 71, 88, 89. Touches `apps/builder/src/{generator,pipeline}` + `apps/builder/prompts/_creativity_preamble.txt`. No template changes.
- **Phase 2 (template polish)** — 2, 11, 13, 17, 18. Touches `template.projectsites.dev/{vite.config.ts,src/components/blocks}`. New `blocksManifest.schema.json`.
- **Phase 3 (quality + observability)** — 41, 71-80, 91-94. New `_validation.json` aggregator, parallel validator runner.
- **Phase 4 (PWA + SEO auto-scaffold)** — 33, 41-50, 51-60.
- **Phase 5 (ongoing — distribution)** — 91-100. Apply only approved integrations with verified account ownership.

Block library (50 blocks) is Phase 2 prerequisite — see `15-site-generation/homepage-block-library.md`.

## Reference

- Pairs with: `template-system.md` + `build-prompts.md` + `quality-gates.md` + `homepage-block-library.md`.
- Tracks: `~/.claude/projects/-Users-apple-emdash-projects-projectsites-dev/memory/project_progressive_rebuild.md` (delight queue) — every iteration must surface ≥1 new delight from the list above.
- This file IS the integration plan; new ideas append here, never inline elsewhere.
