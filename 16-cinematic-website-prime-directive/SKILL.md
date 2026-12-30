---
name: "cinematic-website-prime-directive"
description: "Use when asked to make a website, build a site for a business or rebuild an existing domain from a short brief. Defines the cinematic website checklist from initial research through production review."
when_to_use: "Any one-line website prompt: 'Make a website for X', 'Build a site for Y', 'Rebuild Z.com', or equivalent. Trumps generic 06-build-and-slice-loop."
effort: "xhigh"
model: "inherit"
priority: 2
pack: "website-build"
stage: stable
triggers:
  - "make a website"
  - "build a site"
  - "make site for"
  - "build site for"
paths:
  - "org:website_build"
---

# Cinematic Website Prime Directive

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~3100 -->

Load `rules/website-build-manifest.md` for phase order, acceptance and `EMDASH_*` settings. Record evidence for checks 1–100 and 111–118 on every build. Apply 101–110 to source-site enhancements. Explain exclusions for conditional capabilities. Record missing evidence as unresolved.

## 1. Cinematic Visual Doctrine (1-10)

1. Dark-first (`#060610` base) + bold accent (`#00E5FF` / `#7C3AED` / `#50AAE3`) — never neutral grey
2. Use fluid type with relative bounds and check resizing to 200%.
3. Subset licensed Sora, Space Grotesk and JetBrains Mono. Preload only critical fonts.
4. Keep panels legible without backdrop filters or transparency.
5. Provide fallback colors for OKLCH ramps and verify rendered contrast.
6. Balance short headings and check wrapping in each supported language.
7. Choose one signature moment per page. See `reference/aesthetic-quality-lexicon.md`.
8. Prefer approved original hero media. Generate only for authorized gaps.
9. Choose a layout that serves the primary action and reading order.
10. Balance dense sections with whitespace.

## 2. Pre-Hydrated SPA + Routing (11-20)

11. Use React 19, Vite, @theme.tools/ui, Tailwind v4 and TanStack Router.
12. Prerender static marketing pages with their final content and metadata.
13. Use SSR for request-specific content and keep private responses out of shared caches.
14. Compose dashboard and admin routes with the same shared UI and router.
15. For SPA transitions use `document.startViewTransition` when available. Keep ordinary navigation usable with reduced motion or missing support.
16. Hydrate server-rendered markup with matching initial state. Check for hydration warnings.
17. Preload likely destinations on intent through TanStack Router. Avoid speculative writes.
18. Restrict speculative prerendering to safe public URLs. Defer analytics until activation and consent.
19. Split routes on demand and inspect actual production chunks.
20. Verify public HTML contains the primary heading and route metadata before hydration.

## 3. PWA Kit (21-30)

21. Link a valid `site.webmanifest` with identity, start URL, scope, display and theme.
22. Include representative narrow and wide screenshots for install previews.
23. Add useful shortcuts. Declare handlers only for supported workflows.
24. Test 192/512 icons and maskable safe areas on installed surfaces.
25. Keep private responses out of Workbox caches. Revalidate public HTML and cache immutable assets by hash.
26. Verify the branded public offline fallback on a repeat visit without connectivity.
27. Show install UI only when supported. Provide tested manual instructions elsewhere.
28. Check the 180×180 Apple touch icon and actual home-screen launch.
29. Request supported push notifications only on explicit opt-in.
30. Test worker recovery with an update at the same URL. Limit cleanup to app-owned caches.

## 4. Structured Data + Rich Snippets (31-40)

31. Supply accurate JSON-LD per public page. Start with WebPage and avoid type quotas.
32. Place WebSite and Organization on the home page when supported by facts.
33. Use accurate page types and breadcrumbs that reflect navigation.
34. Include real authors and meaningful modification dates where relevant.
35. Match structured claims to visible content.
36. Run `15-site-generation/validate-jsonld-schema.mjs` and test eligible features with Google's Rich Results Test.
37. Cite quantitative claims visibly. Use `citation` where supported by the schema.
38. Keep any additional microdata consistent with the graph.
39. Reuse stable entity IDs and resolve conflicting declarations.
40. Apply language and access properties where supported and truthful.

## 5. SEO + AI Search / GEO (41-50)

41. Follow the local title (50–60) and description (120–156) limits. Avoid keyword quotas.
42. OG card 1200×630 ≤100KB BRANDED (not scraped photo)
43. Verify social metadata, including image alternatives, with `15-site-generation/validate-route-metadata.mjs`.
44. List public canonical URLs in the sitemap. Set `lastmod` only for substantiated changes.
45. Apply the approved crawler policy in robots.txt. Protect private content separately.
46. Keep optional `llms.txt` links current.
47. Write clear, independently useful answers. Avoid citation promises.
48. Use FAQPage only for genuine, visible questions and answers.
49. Lead with the answer when the query warrants it.
50. Per-route canonical URL (custom hostname when `primary_hostname` set)

## 6. Third-Party Integrations (51-60)

51. Apply consent defaults before eligible analytics tags and test denial and withdrawal.
52. Limit PostHog capture to approved data. Verify payloads and persistence.
53. Use server-side `@sentry/cloudflare` with `withSentry` and the configured DSN. Check a safe test event.
54. Verify Workers tracing and approved export destinations with a sample trace.
55. Use AI Gateway for configured product traffic only. Keep internal subscription CLIs separate.
56. Validate Turnstile tokens via Siteverify on protected forms. Test expiry, retry and accessible fallback.
57. Wire Stripe checkout, Amazon SES transactional mail and Better Auth where required. Retain existing Clerk M2M integrations.
58. Calendly / Cal.com inline booking when applicable
59. Lazy-load approved map embeds below the fold. Provide the verified address in text.
60. For a command palette, test Cmd+K and Ctrl+K, initial input focus, Escape and focus restoration. Enable chat only when required.

## 7. Performance + Core Web Vitals (61-70)

61. Measure field metrics at p75 by device group. Target LCP ≤2.0s, ideally ≤1.5s.
62. CLS ≤0.05 — every image, iframe, ad slot has explicit dimensions
63. Target INP ≤100ms. The good field threshold is ≤200ms.
64. Prioritize the LCP image in HTML. Match any necessary preload to the actual responsive source.
65. Compare AVIF, WebP and a compatible fallback at equal quality.
66. Font woff2 subset w/ `unicode-range` per script
67. JS budget ≤200KB gz / route, no single chunk >250KB gz
68. CSS ≤50KB gz, fonts ≤100KB woff2 preload
69. Largest image ≤200KB. Hero image ≤150KB.
70. Feature-detect Long Animation Frames for diagnosis. Measure actual interactions separately.

## 8. Accessibility WCAG 2.2 AA (71-80)

71. axe-core 0 violations at all 6 bp (375, 390, 768, 1024, 1280, 1920)
72. Contrast ≥4.5:1 body, ≥3:1 large text + UI components
73. Check 24 × 24 CSS px targets and 2.5.8 exceptions manually.
74. Verify keyboard focus is visible (2.4.7).
75. Prevent total focus obstruction (2.4.11). Aim for full visibility and test AAA appearance separately (2.4.13).
76. Provide a single-pointer alternative to dragging unless exempt (2.5.7).
77. Preserve relative order of recurring help mechanisms (3.2.6).
78. Reuse information already supplied in a process unless exempt (3.3.7).
79. Support password managers and paste. Check each authentication step under 3.3.8.
80. Require Lighthouse accessibility ≥95 plus manual review.

## 9. Testing + Verification (81-90)

81. Playwright E2E 6bp covering homepage → key flow → conversion
82. Follow real navigation for journeys. Test direct entry and reload separately.
83. Vitest 5 unit tests for utilities + Zod schemas
84. Check Lighthouse performance ≥90 and accessibility, best practices and SEO ≥95. Pin test conditions.
85. Require visual review ≥9/10 with screenshots and rationale per route.
86. Compare stable screenshots at matching viewport, font and data settings.
87. Yoast GREEN on every content page
88. Build validator: every internal asset resolves, every hyperlink valid, every quantitative claim cited
89. Check CSP violations during E2E and verify configured reporting.
90. `wrangler tail` clean during smoke tests (no Worker errors)

## 10. Deploy + Observability + Done (91-100)

91. Use one authorized release path. Record the Worker version and verify it on the live hostname.
92. For supported gradual releases, monitor each stage and verify rollback compatibility before promotion.
93. CDN purge paired w/ every deploy
94. Verify `/api/health`, release identity, key pages and branded icons.
95. Check D1 Time Travel retention for the current plan. Test restore in isolation.
96. Validate required configuration names at deploy without logging values.
97. Self-Verify Statement per route (URL + smoke test result + 3 screenshots)
98. Verify approved telemetry and confirm excluded events remain absent.
99. Browser console: zero errors, zero CSP violations, zero failed resources
100. Record final evidence and blockers. Require a live verified outcome before completion.

## 11. Source-Site Enhancement (101-110 — fires when prompt names existing domain)

101. For an authorized rebuild, identify the source domain, scope and permitted sources per `rules/source-site-enhancement.md`.
102. Respect robots.txt before collecting public routes. Record keep, merge, 301 or drop decisions in `_url_inventory.json`.
103. Apply the organization floor in `15-site-generation/page-set-expansion.md` and compare it with the validator. Record discrepancies.
104. Follow `rules/i18n-by-demographics.md`. Check local source vintage, geography, denominator and language grouping before applying thresholds. Keep English unprefixed and link translations reciprocally.
105. Select distinct additional pages with verified content and a user purpose. Exclude duplicate slugs.
106. Map old routes to equivalent destinations. Return 404 or 410 for removed pages without replacements.
107. Check legacy IDs, query URLs and duplicate slugs against the map. Verify status and final destination.
108. Verify reports, permissions and citations before publishing claims. Follow `rules/citations.md`.
109. Run `15-site-generation/validate-page-set-completeness.mjs` on retained paths, standard pages, jewels and full locale mirrors. Verify actual rendered content separately.
110. Start independent inventory and research in parallel. Reconcile classifications before building and check the deployed migration.

## 12. Current-Platform Motion + Asset Discipline (111-118 — always on, every build)

111. Gate scroll effects on `@supports (animation-timeline: view())` and `prefers-reduced-motion: no-preference`. Start visible.
112. Use one animation driver. Stop JS on preference changes and unmount.
113. Enhance entrances with `@starting-style`. Check focus and final state without transitions.
114. For a canvas hero cap DPR at 2. Render one static frame with reduced motion.
115. Stop when hidden or offscreen. Provide manual pause for persistent motion and preserve that choice.
116. Span grid cards only where two columns fit. Preserve keyboard order.
117. Keep gradient headings readable across motion, forced colors and clipping failures.
118. Hash immutable assets. Match preloads and Early Hints to the released URL. Test returning visitors.

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Domain Swarm Directive**: Translate cinematic requirements into scoped acceptance criteria for responsive layouts, interaction states, and browser checks.
- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

Before implementation, load `rules/theme-tools-skill-integration.md` from the agent-skills repository and the entry for this skill in `config/theme-tools-skill-map.json`. Apply catalog-first reuse, upstream contribution, thin-consumer adoption, UI-first theme.tools implementation and test-driven verification, and `@theme.tools/telemetry` routing proportionally to this task.

- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.
