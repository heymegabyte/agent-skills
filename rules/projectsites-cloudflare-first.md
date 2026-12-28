---
last_reviewed: 2026-06-29
superseded_by: null
priority: 2
pack: core
triggers:
  - "projectsites"
  - "cloudflare-first"
  - "browser.projectsites"
  - "neon"
  - "upstash"
  - "skyvern"
  - "browserbase"
paths:
  - "concern:cloudflare-workers"
  - "org:website_build"
---

# ProjectSites.dev — Cloudflare-First Platform

Use ProjectSites.dev capabilities first. For gaps, evaluate Cloudflare services against the workload, tenant boundary, region, entitlements, limits and expected cost.

## Infrastructure placement

- Use Workers with Hono for trusted request handling. Prefer service bindings for internal Worker calls and verify authorization at each entry point.
- Keep static content on Workers Static Assets or R2. Select D1 for compatible relational data and Durable Objects for scoped coordination.

## Exceptions

- Use Neon through Hyperdrive when a workload requires PostgreSQL semantics. Scope bindings by approved shard and keep database credentials out of customer code.
- Use Upstash for demonstrated Redis requirements. Consider Fly.io only when approved compute or persistent process needs exceed available Cloudflare options.
- Document each exception, measured constraint, cost, owner and recovery plan.

## First-class Cloudflare primitives

- Verify custom hostname ownership and TLS readiness before routing. Use Workers for Platforms for isolated customer code with restricted bindings.
- Validate public Turnstile submissions server-side. Apply rate limits and WAF controls alongside application authorization.

## Background work

- Give queued operations stable identifiers, bounded retries and dead-letter handling. Test duplicate delivery and recovery after partial success.
- Use Workflows for durable steps and checkpoints. Cron jobs monitor only. Schedule mutations through separately authorized operations.

## AI and communications

- Apply AI Gateway to product inference under its approved routing policy. Keep internal subscription CLIs and local compute outside that gateway.
- Isolate tenant retrieval and enforce usage allowances before model calls. Never cache sensitive prompts across users.
- Use Amazon SES for transactional email and Listmonk for bulk delivery under the approved consent policy.

## The hot path (public site request)

- Resolve the verified hostname and published release before serving tenant content. Key caches by tenant and immutable release.
- Configure Worker-first routing where requests need checks before asset delivery. Test direct asset URLs and unknown hosts.
- Keep optional analytics and external services off the critical path. Record failures without delaying public static reads.

## Browser automation

- Product sessions go through `browser.projectsites.dev`. Check available Browser Run support for Playwright or Stagehand first.
- Use approved Browserbase fallback through Stagehand where required. Keep internal MCP bridges and Skyvern out of customer dependencies.
- Isolate accounts and browser contexts. Redact captured data, enforce timeouts and close task-owned sessions.

## Observability

- Use server-side Sentry per application with release tags and redacted tenant identifiers. Test delivery using controlled errors.
- Gate PostHog events on consent. Enforce allowed event schemas and quotas. Use Analytics Engine for high-volume operational aggregates.

## Site capability manifest + DB allocation

- Keep the authoritative tenant, hostname, plan, database, feature flags, release and manifest revision together. Validate signed manifests before use.
- KV may serve stale data. Recheck critical permissions, revocations and domain transfers against an authoritative source. Fail closed on uncertain ownership.
- Choose no database, D1, a shared PostgreSQL shard or dedicated PostgreSQL from measured needs. Verify tenant isolation and migration recovery before cutover.

## Cross-links

See [placement tradeoffs](cloudflare-lock-in-is-leverage.md), [adapter contracts](cloudflare-hostable-supervisor.md) and [feature flags](feature-flags.md).
