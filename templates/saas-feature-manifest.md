# SaaS Feature Manifest

Copy these 30 groups into the project specification. Record the owner, test method and expected user outcome for every requirement.
Keep the full baseline. Document explicit exceptions with their authority. Link each checked item to fresh evidence for the released revision.

## 1. Authentication and authorization

- [ ] Use Better Auth by default. Preserve existing Clerk machine-to-machine JWT contracts.
- [ ] Email + password signup/login
- [ ] Google Sign-In (one-click)
- [ ] Magic email link (passwordless)
- [ ] User profile page (name, email, avatar, timezone)
- [ ] Password reset flow
- [ ] Email verification
- [ ] Verify sign-out, revocation, expiration and denied access with the old session.
- [ ] Verify account closure, session revocation and the documented retention and erasure workflow.
- [ ] Protected routes (redirect to login if unauthenticated)
- [ ] Role-based access (user, admin, superadmin)

## 2. Billing (Stripe)

- [ ] Free tier (no credit card required)
- [ ] Show the approved Pro price, currency and interval consistently in the UI and checkout.
- [ ] Use hosted Stripe Checkout and verify successful, abandoned and expired sessions in test mode.
- [ ] Stripe Customer Portal (manage subscription, invoices, payment method)
- [ ] Handle [subscription events](https://docs.stripe.com/billing/subscriptions/webhooks) including `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid` and `invoice.payment_failed`.
- [ ] Verify the [Stripe signature](https://docs.stripe.com/webhooks) over the raw body. Claim event IDs with a database unique constraint before processing.
- [ ] Verify retries, duplicates and out-of-order events produce one entitlement transition. Resume failed attempts after a crash without losing a claimed event.
- [ ] Test trial conversion, reminders and cancellation against the approved trial policy.
- [ ] Usage-based metering (if applicable — API calls, storage, seats)
- [ ] Proration on plan changes
- [ ] Dunning emails (payment failed → retry → warn → cancel)
- [ ] Revenue dashboard in admin (MRR, churn, ARPU)
- [ ] Stripe Link for one-click payment
- [ ] Coupon/promo code support
- [ ] Verify annual billing totals and any disclosed discount against the configured price.

## 3. Landing Page

- [ ] Hero section (4-8 word headline, 100-160 char description, primary CTA)
- [ ] Feature grid (3-6 features with icons, headlines, descriptions)
- [ ] Pricing table (free vs pro, feature comparison, toggle monthly/annual)
- [ ] Publish only authentic testimonials and authorized logo references. Disclose applicable material connections.
- [ ] Check that real questions have accurate answers and disclosure controls work with a keyboard.
- [ ] Final CTA section (above footer)
- [ ] Footer (nav links, social icons, legal links, newsletter signup)
- [ ] Substantiate uptime, security and customer claims with dated evidence.
- [ ] Test the animated hero with motion enabled and reduced motion requested.
- [ ] Mobile-responsive at all 6 breakpoints

## 4. Dashboard (authenticated)

- [ ] Overview cards (key metrics — usage, plan status, recent activity)
- [ ] Verify the ten most recent activity records have timestamps and stay within the signed-in tenant.
- [ ] Quick actions (primary workflows accessible in 1 click)
- [ ] Settings page (profile, notifications, billing, API keys, danger zone)
- [ ] Plan usage indicator (how much of quota used, upgrade prompt at 80%)
- [ ] Skeleton loading states (no blank screens)
- [ ] Empty states with action prompts (never "No data")
- [ ] Breadcrumb navigation
- [ ] Responsive sidebar (collapsible on mobile)
- [ ] Verify the default dark theme uses React 19, Vite and `@theme.tools/ui` across public and authenticated surfaces.

## 5. API (Hono RPC)

- [ ] RESTful CRUD endpoints for core resources
- [ ] Exercise the Hono RPC client `hc<AppType>` against successful and failed server responses.
- [ ] Validate inputs with Zod. For signed webhooks verify the original bytes before decoding and validating the payload.
- [ ] Centralized error handler (app.onError + app.notFound)
- [ ] Return a stable error code and safe message. Keep internal details in redacted diagnostics.
- [ ] Test route and identity limits with a 429 response and retry guidance. Use atomic accounting for hard quotas.
- [ ] Check server-side session or token validity and resource ownership on every protected route.
- [ ] Pagination (cursor-based, limit/offset fallback)
- [ ] API versioning (/v1/ prefix)
- [ ] Verify `GET /api/health` exposes status, deployed revision and timestamp without secrets.
- [ ] OpenAPI spec auto-generation
- [ ] CORS (explicit origins, never wildcard in production)
- [ ] Log request IDs, route, latency and status. Redact credentials and private bodies.

## 6. Database (Drizzle + D1/Neon)

- [ ] Schema-first design with Drizzle ORM
- [ ] Test generated migrations on a representative database and document the recovery path.
- [ ] Seed data script for development
- [ ] Indexes on frequently queried columns
- [ ] Test soft deletion, documented retention windows and permanent erasure where required.
- [ ] Audit trail (createdAt, updatedAt, createdBy on all tables)
- [ ] Type-safe queries (no raw SQL)
- [ ] Connection pooling (Neon) or binding (D1)

## 7. Onboarding

- [ ] Welcome modal on first login (value proposition, 3 steps)
- [ ] Guided tour with tooltips (3-5 key features)
- [ ] Progress checklist (sidebar, tracks completion %)
- [ ] Welcome email (branded, links to docs/support)
- [ ] Check PostHog records signup, onboarding, first value and retention once per eligible event under the user's consent settings.
- [ ] Measure time to first value from signup to the first successful core action. Target under 60 seconds.
- [ ] Skip option (never force, but encourage)

## 8. Email delivery

- [ ] Verify Amazon SES transactional delivery and Listmonk bulk campaigns with test recipients. Check sender identity, bounces and complaints.
- [ ] Welcome email (on signup)
- [ ] Email verification (magic link)
- [ ] Password reset email
- [ ] Payment receipt (after successful charge)
- [ ] Payment failed notification
- [ ] Subscription cancelled confirmation
- [ ] Weekly/monthly digest (opt-in)
- [ ] Test the branded header, body, footer and links in light and dark email clients.
- [ ] Apply unsubscribe and suppression settings to marketing mail independently of essential service notices.
- [ ] Verify the configured sender domain and reply address.

## 9. Notifications

- [ ] In-app notification bell with unread count badge
- [ ] Notification preferences per user (email, push, in-app)
- [ ] Test real-time updates, reconnect and duplicate suppression over WebSockets or polling.
- [ ] Request web push permission from a user action. Test denial, revocation and expired subscriptions.
- [ ] Email fallback for offline users
- [ ] Verify system, billing, activity and marketing messages follow the user's delivery preferences.
- [ ] Mark all as read
- [ ] Notification history page

## 10. Admin Panel (/admin)

- [ ] User management (list, search, view, suspend, delete)
- [ ] Feedback/testimonial moderation queue
- [ ] Revenue dashboard (MRR, churn, ARPU, growth chart)
- [ ] System health (uptime, error rate, response time)
- [ ] Exercise `/admin/feature-flags` and verify rollout, rollback and targeting. Start at `enabled=0`, `rollout_percent=0`, `stage=experimental`.
- [ ] Blog post management (CRUD, publish/draft)
- [ ] Newsletter subscriber management
- [ ] Webhook event log (last 100, status, retry)
- [ ] API key management
- [ ] Reject non-admin and wrong-tenant requests at the server. Audit privileged mutations.

## 11. SEO & Content

- [ ] Identify the primary search intent and two relevant specific queries per public page.
- [ ] Write a distinct descriptive title per page. Use 50–60 characters as an editorial target.
- [ ] Write a truthful, unique summary. Aim for 120–156 characters and verify how it reads when truncated.
- [ ] One H1 per page, canonical URL
- [ ] Verify [structured data](https://developers.google.com/search/docs/appearance/structured-data/sd-policies) matches visible content. Use only applicable types.
- [ ] OG image 1200x630 per page
- [ ] Internal links (2+ per page), outbound link (1+ per page)
- [ ] Generate `/sitemap.xml` from canonical public URLs and verify submission where authorized.
- [ ] robots.txt
- [ ] Blog with 3-5 seed posts targeting longtail keywords
- [ ] RSS feed
- [ ] Flesch Reading Ease >= 60 on all user-facing text
- [ ] Yoast GREEN on all checks

## 12. Accessibility (WCAG 2.2 AA)

- [ ] Run axe-core and resolve all violations. Verify keyboard and screen reader use separately.
- [ ] Lighthouse Accessibility >= 95
- [ ] Skip-to-content link
- [ ] Give informative images useful text alternatives. Mark purely decorative images with `alt=""`.
- [ ] ARIA landmarks (header, nav, main, footer)
- [ ] Verify visible focus indicators remain unobscured and contrast with adjacent colors in every state.
- [ ] Keyboard navigation for all interactions
- [ ] Color contrast >= 4.5:1 (normal), >= 3:1 (large)
- [ ] Check touch targets against the project goal of 44 × 44 CSS pixels.
- [ ] prefers-reduced-motion respected on all animations
- [ ] Screen reader tested (heading hierarchy, form labels, button text)

## 13. Performance

- [ ] Verify Lighthouse Performance ≥90 and Accessibility, SEO and Best Practices ≥95 each.
- [ ] Measure [Core Web Vitals](https://web.dev/articles/vitals) at the 75th percentile by device class. Target LCP ≤2.5 s, CLS ≤0.1 and INP ≤200 ms. Separate field and lab results.
- [ ] JS bundle < 200KB compressed
- [ ] CSS < 50KB compressed
- [ ] Set image dimensions and test responsive WebP delivery within the 200 KB image budget.
- [ ] Keep total fonts below 100 KB and test `font-display: swap` for layout shifts.
- [ ] Lazy loading on below-fold images
- [ ] Preconnect to critical origins

## 14. Security

- [ ] Verify nonce-based CSP with `strict-dynamic`, scoped resource directives and Trusted Types. Exercise blocked and allowed resources.
- [ ] HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy
- [ ] Zod validation on ALL external input at boundaries
- [ ] No eval(), innerHTML, document.write()
- [ ] Verify Turnstile tokens with [Siteverify](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) on the server. Reject expired and replayed tokens.
- [ ] Rate limiting on auth endpoints (5 req/min)
- [ ] Use Worker secrets and confirm values stay out of source, client assets, logs and test reports.
- [ ] Reject unapproved origins. Check preflight and credentialed cross-origin requests.
- [ ] Reject invalid webhook signatures before side effects.
- [ ] SQL injection prevention (parameterized queries via Drizzle)
- [ ] XSS prevention (escape all user content in HTML output)
- [ ] CSRF protection on state-changing endpoints

## 15. PWA & Web Manifest

- [ ] manifest.json with screenshots (wide + narrow), shortcuts (96px icons)
- [ ] Verify the installed display mode, supported display overrides and fallback when a platform ignores optional manifest fields.
- [ ] Test the service worker offline page, upgrades and logout. Exclude authenticated and tenant-specific responses from shared caches.
- [ ] Favicon set (16, 32, 180, 512)
- [ ] Apple touch icon
- [ ] humans.txt, security.txt, opensearch.xml, browserconfig.xml

## 16. Internationalization

- [ ] English + Spanish minimum
- [ ] Language selector in navbar/footer
- [ ] Review translated content before release and verify fallback behavior for missing messages.
- [ ] Verify reciprocal hreflang links and distinct canonical URLs for each localized public page.
- [ ] Locale-aware dates, numbers, currency
- [ ] Test right-to-left layout, mixed text and locale-specific form inputs.

## 17. Search (Cloudflare AI Search)

- [ ] Cmd+K command palette (Linear/Notion style)
- [ ] Test shortcut help, remapping or disabling single-key shortcuts, and ordinary typing inside controls.
- [ ] Full-text search across user data
- [ ] Verify semantic and keyword retrieval after index refresh. Test deletion and stale-result handling.
- [ ] Bind each query to the authorized tenant on the server and recheck access to retrieved documents. Include a cross-tenant denial test.
- [ ] Choose [AI Search namespaces](https://developers.cloudflare.com/ai-search/concepts/namespaces/) and instance placement from current limits and isolation needs.
- [ ] Authenticate MCP requests and enforce the same tenant and document permissions as the UI.
- [ ] Recent searches, keyboard navigation
- [ ] Review aggregate search and zero-result metrics. Exclude raw private queries and tenant identifiers.

## 18. Error Handling

- [ ] Custom 404 page (branded, helpful navigation)
- [ ] Custom 500 page (branded, "Something broke on our end")
- [ ] Custom 503 page (maintenance mode)
- [ ] Offline page (PWA)
- [ ] Form validation errors (inline, specific, helpful)
- [ ] Announce async errors to assistive technology and keep actionable recovery instructions visible.
- [ ] Verify redacted server exceptions and private source maps against the running Sentry release.
- [ ] Graceful degradation (third-party script fails → fallback)

## 19. Analytics & Observability

- [ ] Where required, verify GA4 through GTM with consent denied by default and tested updates and withdrawal.
- [ ] Verify PostHog product events, consent controls, replay masking and feature flag exposure.
- [ ] Verify server-side Sentry on Workers and correlation with Workers traces. Exclude sensitive payloads.
- [ ] Event taxonomy (signup, login, upgrade, feature_used, error)
- [ ] Funnel tracking (landing→signup→onboarding→activation→payment)
- [ ] Scroll depth + engagement tracking
- [ ] Monitor `/api/health` with the configured service and verify failure detection and recovery.

## 20. Social & Marketing

- [ ] Verify Open Graph metadata on public shareable pages only. Exclude private previews and tenant data.
- [ ] Twitter Card meta tags
- [ ] Social share buttons on blog posts
- [ ] Newsletter signup (footer + dedicated section)
- [ ] Preview social posts in Postiz. Send only with explicit publication authority.
- [ ] Review public changelog entries for secrets, private issue names and unreleased features before publication.

## 21. Legal & Compliance

- [ ] Review the privacy notice against actual data flows, processors, retention and applicable rights.
- [ ] Terms of Service page
- [ ] Inventory cookies and local storage under each consent state, including self-hosted analytics.
- [ ] Authenticate erasure requests, document exceptions and verify completion across processors and restore workflows.
- [ ] Age verification (if required by domain)
- [ ] Accessibility statement
- [ ] Keep raw payment data outside the app and verify applicable [PCI responsibilities](https://docs.stripe.com/security/guide).

## 22. Developer Experience

- [ ] Keep project instructions consistent across supported clients. Record native differences in `AGENTS.md`, `CLAUDE.md` and `GEMINI.md` where used.
- [ ] README.md (install.doctor template, shields.io badges, dividers)
- [ ] TypeScript strict mode
- [ ] Run oxlint, ESLint and Prettier through local checks and Lefthook.
- [ ] JSDoc on all exported functions
- [ ] Verify every feature through its real journey at six breakpoints. Record failures and timings.
- [ ] Run checks and releases independently of GitHub Actions. Keep Actions disabled unless explicitly requested for a one-off `workflow_dispatch`.
- [ ] Environment variables documented
- [ ] Local development instructions
- [ ] Conventional commits

## 23. Easter Egg

- [ ] At least one hidden delight (via URL parameter)
- [ ] Test keyboard dismissal, focus restoration and reduced motion. Keep essential controls accessible without canvas.
- [ ] Contextually appropriate and genuinely fun

## 24. AI Integration

- [ ] Test Workers AI retrieval against authorized site content with citations, missing evidence and denied documents.
- [ ] Review generated text alternatives, translations and metadata against the original content.
- [ ] Compare semantic search results against documented queries and expected sources.
- [ ] Verify copilot tool calls enforce the acting user's permissions, require authorization for side effects and fail safely.

## 25. Backup & Recovery

- [ ] Schedule protected database backups, verify retention and record recovery time and recovery point targets.
- [ ] Back up configuration and required secret names. Exclude secret values from the configuration archive.
- [ ] Restore into an isolated database and verify record counts, permissions and representative user journeys.
- [ ] Rollback procedure documented
- [ ] Data retention policy

## 26. Workflow Orchestration (Inngest)

- [ ] For Hono use [`serve` from `inngest/hono`](https://www.inngest.com/docs/learn/serving-inngest-functions). Verify signing, deployment URL and provider registration.
- [ ] Test retry and restart at every durable step, including repeated delivery after a partial failure.
- [ ] Onboarding sequence (welcome email → day 3 tip → day 7 NPS → day 14 upgrade prompt)
- [ ] Coordinate payment recovery with Stripe Billing. Verify retries and notices without duplicate charges.
- [ ] Verify webhook signatures, persist work durably, acknowledge promptly and handle downstream retries idempotently.
- [ ] Scheduled tasks (daily digest, weekly report, monthly cleanup)
- [ ] Event-driven architecture (user.signup → trigger onboarding + analytics + welcome email)
- [ ] Dead letter queue for failed events
- [ ] Inngest dashboard for monitoring workflows (or admin panel integration)

## 27. Competitive Intelligence (Firecrawl)

- [ ] Review 5–10 relevant public alternatives. Use authorized research tools and respect site access limits.
- [ ] Compare features, pricing tiers, design patterns, copy tone and documented technology choices.
- [ ] Comparison table generated in SPEC.md
- [ ] Design inspiration screenshots captured and stored
- [ ] SEO keyword gaps identified (competitor keywords we're missing)
- [ ] Feature gap analysis (what competitors have that we don't)

## 28. Testing & QA (Stagehand + Playwright)

- [ ] Use Playwright role and label locators first. Use explicit test IDs for stable contracts.
- [ ] Stagehand act()/extract()/observe() as fallback for dynamic content
- [ ] Run Stagehand observation after deterministic tests and reproduce discovered issues with assertions.
- [ ] Run production-safe journeys from the homepage with a synthetic tenant. Isolate destructive tests and use test billing and messaging channels.
- [ ] Test at viewport widths of 375, 390, 768, 1024, 1280 and 1920 CSS pixels.
- [ ] Screenshots at every breakpoint → AI vision critique
- [ ] axe-core accessibility audit in every test run
- [ ] Console error assertion (zero tolerance)
- [ ] Fail on unexpected network errors. Assert intentional denial and validation responses explicitly.
- [ ] Visual regression baseline (screenshot diff on subsequent deploys)
- [ ] Test valid, empty, invalid, boundary, upload and timeout cases. Keep adversarial input fixtures isolated.
- [ ] Verify coverage and mutation floors from [the delivery rule](../rules/complete-saas-before-first-review.md). Include untested production files.

## 29. Pre-Build Research Phase

- [ ] Validate product, user and business assumptions against the brief and evidence before relying on domain inference.
- [ ] Document 5–10 alternatives, source URLs, review dates, user needs and comparison criteria in line with `rules/competitor-research.md`.
- [ ] Verify search intent and two related queries for each public page.
- [ ] Capture two or three relevant public landing pages for design comparison with dated source links.
- [ ] Compare the feature matrix against documented user needs and product differentiators.
- [ ] Build `SPEC.md` from the manifest, competitor research and verified product requirements.
- [ ] progress.md initialized with all ACs unchecked

## 30. Autonomous Build Loop

- [ ] Start with a failing test for the next outcome. Implement, verify, deploy under the release lease and read back the durable result.
- [ ] At 60% context, preserve the revision, owner, completed evidence and remaining work in `progress.md` for the next session.
- [ ] Build and publish each authorized slice through one release owner. Purge affected caches and verify the live domain and rollback path.
- [ ] Run the completeness checker against the requirements, live routes and user action catalog.
- [ ] Use the independent idea engine to review remaining gaps and record justified improvements.
- [ ] Implement authorized improvements with confidence ≥0.8 and positive net value, then refresh evidence.
- [ ] Document unresolved recommendations and any approval boundaries.
- [ ] Final AI vision critique at all breakpoints
- [ ] Verify each outcome against the running revision with a negative control that detects incorrect behavior. Require two refreshed rounds without new winners.

**Completion evidence for all 30 categories**

Attach test results, release identity, readback and unresolved exceptions. Use browser, API, operational and review evidence appropriate to each outcome.
