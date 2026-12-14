# Standards Kernel

Reference these by ID. Don't repeat definitions across files.

## #wcag22 — WCAG 2.2 AA (9 new criteria)

- [WCAG 2.2 additions](../07-quality-and-verification/accessibility-gate.md#wcag-22-additions) include two A, four AA and three AAA criteria. Verify every applicable A and AA criterion manually alongside axe scans.
- Contrast ≥4.5:1 normal text, ≥3:1 large text and required visual cues.

## #ada — Web and mobile accessibility deadlines

See the [jurisdiction worksheet](../07-quality-and-verification/wcag-2-2-2026.md#compliance-deadlines) for DOJ Title II population thresholds, HHS Section 504 employee thresholds, EU service exemptions and official sources. Verify applicability and current national law before making claims.

## #owasp2025 — OWASP Top 10:2025

1. Broken Access Control (incl SSRF)
2. Security Misconfiguration
3. Supply Chain
4. Injection
5. Crypto Failures
6. (new) #10 Mishandling Exceptional Conditions

## #cwv — Core Web Vitals (cinematic targets)

- LCP ≤2.0s (target ≤1.5s)
- CLS ≤0.05
- INP target ≤100ms, ceiling ≤200ms
- Measure the 75th percentile of visits separately for mobile and desktop. Use long animation frames for diagnosis where supported.

## #breakpoints — 6 breakpoints

375 (iPhone SE) · 390 (Pixel 7) · 768 (iPad) · 1024 (laptop) · 1280 (desktop) · 1920 (wide)

## #budget — Asset budget per route

- JS ≤200KB gz total, no chunk >250KB gz
- CSS ≤50KB gz
- Fonts ≤100KB woff2 preload
- Largest image ≤200KB
- Total images ≤500KB
- Hero ≤150KB

## #brand — Megabyte brand

- Colors: `#060610` `#00E5FF` `#50AAE3` `#7C3AED`
- Fonts: Sora (body) · Space Grotesk (headings) · JetBrains Mono · Clash Display (hero)
- Tone: dark-first, bold, anti-slop, "Hey" not "Hi"
- Contact: `hey@megabyte.space`

## #ailen — Banned anti-slop copy

`delve | leverage | unleash | revolutionize | best-in-class | cutting-edge | discover | innovative | seamless | robust | synergy | elevate | empower | transformative | limitless | game-changing | next-generation | world-class | turnkey | disrupt | scalable | utilize | facilitate | state-of-the-art | paradigm | holistic | harness | foster | bolster | spearhead | tapestry | landscape | ecosystem | streamline | cornerstone | pivotal | myriad | plethora | supercharge | boundless`

Banned unsourced authority: `studies show | research suggests | most users | industry-leading | trusted by | proven | widely-recognized | leading provider | recent studies | experts agree | countless | numerous | typically | generally`

## #aicrawlers — robots.txt AI crawler list

Explicit Allow/Disallow per: GPTBot · ClaudeBot · Claude-User · Claude-SearchBot · PerplexityBot · Google-Extended · CCBot · Bytespider

## #jsonld — Required JSON-LD per page

WebPage floor. Add Organization · BreadcrumbList · FAQPage · Person · Product · Service ONLY when real entities. Never pad. FAQPage only when real Q&A exists.

## #stack — Default stack

- Edge: CF Workers + Hono
- Frontend: React 19 + Vite + SSR/SSG + TanStack Router + Tailwind v4 + shadcn/ui (default) OR Angular 22 + Nx + Spartan UI (when chosen)
- DB: D1 (read-replicas, Sessions API) / Neon (via Hyperdrive)
- Cache: Upstash / KV
- ORM: Drizzle v1 RQBv2 + Zod 4
- Auth: Clerk (M2M JWT)
- Payments: Stripe + Link DEFAULT (accept; IBP 2.6%+30¢) / Stripe Billing (SaaS) / Connect (payouts) / Square on prompt request only
- Jobs: Inngest / Workflows v2
- Email: Amazon SES (sole rail) + Listmonk (bulk); SendGrid break-glass
- Runtime: Node 24 native TS / Bun 1.4+
- TS: 7.0 native-Go compiler, strict (alias TS 6.x for typescript-eslint/ts-morph until 7.1 ships the stable programmatic API)
- Lint: oxlint + ESLint 10 + Prettier (NEVER Biome)
- Hooks: lefthook (NOT husky)
- Test: Playwright v1.59+ + Vitest 5
- Observability — every Worker uses server-side Sentry + PostHog + Workers Tracing through `@theme.tools/telemetry`; add consent-aware GA4/GTM/Axiom for acquisition needs and Langfuse/AI Gateway for AI workloads
- Versions current as of 2026-10-04 (bump on major release): Angular 22 (GA Jun'26; annual majors now — v23 → Jun'27; **pins TS 6.x, NOT the 7.0 Go compiler** until Angular supports the 7.1 native API) · Node 24 Active-LTS (22→maint EOL Apr'27; **Node 26 → Active-LTS Oct 28'26**, when Node shifts to 1-major/year all-LTS) · TS 7.0 Go-compiler (GA Jul'26; React/Node path) · Bun 1.4.2 · Vitest 5 · **Nx 23.2 (Angular-22 support landed Nx 23.1 — Nx 22 can't build Ng22)** · Playwright 1.63 · Tailwind v4.3 · Capacitor 8 (9=alpha)

## #integrations — Auto-provision tiers

Worker baseline: Sentry `@sentry/cloudflare` v11 + PostHog + Workers Tracing through `@theme.tools/telemetry`
Acquisition/marketing capability: add consent-aware GA4/GTM + Axiom where required
AI/agent capability: add Langfuse with 2500ms fail-open behavior + AI Gateway where required

## #model — Model routing

- Opus 4.8 (`claude-opus-4-8`) — architecture, security review, planning, visual QA, completeness, multi-file refactor. 1M ctx, 128K out. Adaptive thinking only. (4.7/4.6 = fallback chain.)
- Fable 5 (`claude-fable-5`) — Mythos-class tier above Opus (same model as Mythos 5; Fable adds dual-use safeguards): route the single hardest architecture/security/completeness judgment when available; fallback Opus 4.8.
- Sonnet 4.6 (`claude-sonnet-4-6`) — implementation, feature, debug, test, simplify, deploy. 1M ctx, 64K out.
- Haiku 4.5 (`claude-haiku-4-5`) — format, lint, changelog, content, simple review, hook eval, cost estimate. 200K ctx, 64K out.
- Subagent default: `CLAUDE_CODE_SUBAGENT_MODEL=claude-sonnet-4-6`
- Full tiers · quota-fallback · effort params · DeepSeek/Workers-AI provider routing → `rules/model-routing.md`

## #cmdk — Cmd+K mandate

`Meta+K` / `Ctrl+K` opens AI chat or command palette AND focuses input on same frame. `autofocus` + post-mount `.focus()` OR `requestAnimationFrame(() => inputRef.current?.focus({preventScroll:true}))` after open-state flip. Already open → re-focus + select text. Esc → return focus to trigger. Build gate: Playwright `press('Meta+K')` then assert input focused.

## #hooks — Determinism order

hooks > rules > skills > prompts

Wired in `~/.claude/settings.json` § hooks.*:

- `~/.claude/hooks/enforce-tdd-e2e.py` (PostToolUse)
- `~/.claude/hooks/session-start-reminders.py` (SessionStart)
- `~/.claude/hooks/sync-desktop-skills.py` (Stop + UserPromptSubmit)

## #predict — Predictive completeness

- Prompt = SEED, not spec. Predict the 80% from the 20%: enumerate the FULL eventual scope (routes · features · every state · gorgeous · AI-native · prod gates) and build it pass-1.
- Enumerate the space; never react to the visible subset. "Concise" = tight execution, NEVER narrow scope.
- Gate DONE against the prediction, not the literal ask. A re-prompt on the same surface = a prediction miss → fold the missed item back (`[[predictive-completeness]]` · `[[prompt-as-training-signal]]`).
