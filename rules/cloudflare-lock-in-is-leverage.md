---
last_reviewed: 2026-06-29
superseded_by: null
name: "cloudflare-lock-in-is-leverage"
priority: 2
pack: "backend"
triggers:
  - "cloudflare"
  - "workers"
paths:
  - "concern:cloudflare-workers"
---

# Cloudflare Lock-In Is Leverage

Prefer Cloudflare-native services through ProjectSites.dev where applicable. Choose the simplest supported deployment that meets the user's requirements.

## Cost and fit

- Estimate usage by workload, including requests, CPU time, storage, operations, transfer and recovery. Verify current plan allowances.
- Include maintenance effort, customer requirements and migration risk in the decision. Record assumptions and a threshold for reconsideration.

## Do

- Generate types with `wrangler types`. Use trusted bindings such as `env.DB` directly inside Cloudflare implementations.
- Keep authorization, business identifiers and data contracts explicit. Document backup, export, restore and release compatibility.

## Avoid

- Skip speculative providers and duplicate abstraction layers. Do not rely on background work for guaranteed delivery.
- Never use exception passthrough to bypass authentication, authorization or tenant routing. Test failure paths on protected resources.

## Allowed exceptions

- Choose Neon through Hyperdrive for required PostgreSQL features and Upstash for demonstrated Redis needs.
- Keep approved third-party integrations such as Stripe, Sentry, PostHog and Amazon SES within their own data and credential boundaries.

## Source control and delivery

- Prefer GitHub for authorized source hosting. Verify account ownership, repository visibility, plan and storage limits before publication.
- GitHub Actions stays disabled by default. Run tests and releases independently. Reserve manual dispatch for explicit one-off requests.
- Keep repository push, package publication, Worker deployment and live verification as separate recorded outcomes.

## Adapter contracts

Follow [Cloudflare hostable guidance](cloudflare-hostable-supervisor.md) where a capability needs alternate implementations or isolation.
Verify ordering, duplicate delivery, consistency and retry semantics at each boundary. Rehearse a documented fallback before claiming it works.
