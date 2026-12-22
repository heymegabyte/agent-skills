---
last_reviewed: 2026-06-29
superseded_by: null
name: "observability-ops-supervisor"
priority: 3
pack: "backend"
triggers:
  - "observability"
  - "logging"
  - "tracing"
paths:
  - "concern:observability"
---

# Observability + Ops Supervisor

Review major actions, error paths, workflows and admin health views against [production telemetry policy](production-observability-default-on.md).

## Signal ownership

- Use `@sentry/cloudflare` for eligible Worker exceptions. Verify the environment, release, capture filters and a sanitized synthetic error at the destination.
- Keep Sentry server-side. Verify browser failures through isolated journey tests and approved, minimized diagnostics.
- Use structured server logs and verified Workers traces for operations. Keep audit records for sensitive actions independent of sampled telemetry.
- Use PostHog for permitted activation events. Route acquisition through one consent-aware GA4/GTM implementation where applicable.

## Correlation

- Generate opaque request identifiers in trusted code. Validate incoming trace context and restrict propagation to approved destinations.
- Link workflow and AI run identifiers only where needed. Avoid user identifiers, credentials and unbounded labels.
- Apply tenant authorization to status views and exports. Show latency distributions, error rates, backlog age, spend and sample freshness.

## Verification

- Exercise consent denied, consent granted and withdrawal with synthetic data. Check browser network requests and downstream ingestion separately.
- Simulate an unavailable exporter. Local reproduction and the primary task must work with optional analytics disabled.
- Verify operational alerts through an approved test route. Keep external notifications within explicit authorization.
