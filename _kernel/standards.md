# Standards Kernel

Reference these by ID. Don't repeat definitions across files.

<a name="wcag22"></a>

## #wcag22 — WCAG 2.2 AA (9 new criteria)

- [WCAG 2.2 additions](../07-quality-and-verification/accessibility-gate.md#wcag-22-additions) include two A, four AA and three AAA criteria. Check all applicable A and AA criteria across the complete journey using manual tests alongside axe scans.
- Use at least 4.5:1 contrast for normal text and 3:1 for large text. Check required non-text cues against adjacent colors at 3:1 where applicable.

<a name="ada"></a>

## #ada — Web and mobile accessibility deadlines

See the [jurisdiction worksheet](../07-quality-and-verification/wcag-2-2-2026.md#compliance-deadlines) for DOJ Title II population thresholds, HHS Section 504 employee thresholds, EU service exemptions and official sources. Verify applicability and current national law before making claims.

<a name="owasp2025"></a>

## #owasp2025 — OWASP Top 10:2025

Use the [official categories](https://owasp.org/Top10/2025/) to organize review. Record tested controls, scope and gaps separately.

1. Broken access control
2. Security misconfiguration
3. Software supply chain failures
4. Cryptographic failures
5. Injection
6. Insecure design
7. Authentication failures
8. Software or data integrity failures
9. Security logging and alerting failures
10. Mishandling of exceptional conditions

<a name="cwv"></a>

## #cwv — Core Web Vitals (cinematic targets)

These local targets are stricter than the [public thresholds](https://web.dev/articles/vitals).

- LCP ≤2.0s (target ≤1.5s)
- CLS ≤0.05
- INP target ≤100ms, ceiling ≤200ms
- Measure the 75th percentile of visits separately for mobile and desktop. Use long animation frames for diagnosis where supported.

<a name="breakpoints"></a>

## #breakpoints — 6 breakpoints

Test widths of 375, 390, 768, 1024, 1280 and 1920 CSS pixels. Record the viewport and browser. Separately check [reflow at 320 CSS pixels](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) for vertically scrolling content.

<a name="budget"></a>

## #budget — Asset budget per route

- JS ≤200KB gzip total on initial load. Check lazy chunks separately against the 250KB gzip limit.
- CSS ≤50KB gz
- Fonts ≤100KB woff2 preload
- Largest image ≤200KB
- Total images ≤500KB
- Hero ≤150KB

<a name="brand"></a>

## #brand — Megabyte brand

- Colors: `#060610` `#00E5FF` `#50AAE3` `#7C3AED`
- Fonts: Sora (body) · Space Grotesk (headings) · JetBrains Mono · Clash Display (hero)
- Tone: dark-first, bold, anti-slop, "Hey" not "Hi"
- Contact: `hey@megabyte.space`

<a name="ailen"></a>

## #ailen — Banned anti-slop copy

`delve | leverage | unleash | revolutionize | best-in-class | cutting-edge | discover | innovative | seamless | robust | synergy | elevate | empower | transformative | limitless | game-changing | next-generation | world-class | turnkey | disrupt | scalable | utilize | facilitate | state-of-the-art | paradigm | holistic | harness | foster | bolster | spearhead | tapestry | landscape | ecosystem | streamline | cornerstone | pivotal | myriad | plethora | supercharge | boundless`

Banned unsourced authority: `studies show | research suggests | most users | industry-leading | trusted by | proven | widely-recognized | leading provider | recent studies | experts agree | countless | numerous | typically | generally`

<a name="aicrawlers"></a>

## #aicrawlers — robots.txt AI crawler list

- Choose access by purpose. Review [OpenAI](https://platform.openai.com/docs/bots) search and training tokens separately, and check ClaudeBot, Claude-User and Claude-SearchBot against [Anthropic guidance](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler).
- Check PerplexityBot, CCBot and Bytespider against current operator documentation before changing policy. Google-Extended is a product control token.
- Verify the published robots.txt for each origin. Enforce access to private resources with authentication and authorization.

<a name="jsonld"></a>

## #jsonld — Required JSON-LD per page

Use WebPage as the house baseline. Mark up Organization, BreadcrumbList, FAQPage, Person, Product and Service only where the visible page supports them. Validate against [structured data policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies). Search appearance remains discretionary.

<a name="stack"></a>

## #stack — Default stack

- Use Cloudflare Workers and Hono. Follow the [frontend rule](../rules/frontend-stack.md) for React 19, Vite, SSR/SSG, TanStack Router, Tailwind v4 and `@theme.tools/ui`.
- Use D1 with Sessions where needed or Neon via Hyperdrive. Keep cache selection explicit between Upstash and KV. Use Drizzle and Zod for typed inputs.
- Use Better Auth by default. Retain Clerk where existing integrations depend on its M2M JWTs.
- Follow [payment policy](../rules/payments.md) for Stripe with Link, Billing and Connect. Use Square only on explicit request. Verify fees for the account and market.
- Choose Inngest or Workflows for jobs. Use Amazon SES for transactional mail and Listmonk for bulk campaigns. Reserve SendGrid for authorized recovery.
- Follow the repository lockfile and supported runtime. House targets include Node 24 or Bun 1.4+, strict TypeScript, oxlint, ESLint, Prettier and Lefthook.
- Verify Playwright and Vitest versions against the project manifest. Record the actual runtime, compiler and browser versions with test results.

<a name="integrations"></a>

## #integrations — Auto-provision tiers

- Use server-side Sentry on Workers with PostHog and Workers Tracing through `@theme.tools/telemetry`. Redact sensitive data before transmission.
- Add consent-aware GA4/GTM and Axiom where required.
- Keep Langfuse tracing fail-open with a 2500ms timeout and circuit breaker. Use AI Gateway for applicable product workloads. Keep local CLI work on approved routes.

<a name="model"></a>

## #model — Model routing

- Follow [provider policy](../rules/agent-provider-policy.md) and [model routing](../rules/model-routing.md). Verify the installed client, available model and authentication before dispatch.
- Claude leads architecture, Codex reviews evidence and implementation, and Gemini leads visual review. Route bounded implementation to OpenCode with DeepSeek where available.
- Record unavailable providers and any approved fallback. Keep subscription sessions separate from billed product API credentials.

<a name="cmdk"></a>

## #cmdk — Cmd+K mandate

Use `Meta+K` on macOS and `Ctrl+K` elsewhere to open the command palette or chat. Focus the mounted input immediately. Repeated invocation returns focus to the input.

For a modal, keep keyboard navigation inside it. Test both shortcuts, focus placement, Tab navigation and Escape. Restore focus to the invoking control or a logical successor.

<a name="hooks"></a>

## #hooks — Determinism order

Prefer deterministic hooks for repeatable checks, rules for policy, skills for workflows and prompts for task details. This preference never changes instruction authority.

Verify active hook configuration, event, matcher and observed result on the current client. If a hook is absent, run the equivalent authorized check and record any gap.

<a name="predict"></a>

## #predict — Predictive completeness

- Infer related states, failure paths and verification needs within the authorized objective.
- Check the requested outcome against current evidence. Report unresolved work and distinguish recommendations from authorization.
- When a request recurs, inspect the earlier result and capture verified lessons in the owning guidance.
