---
last_reviewed: 2026-11-29
superseded_by: null
name: "production-observability-default-on"
priority: 2
pack: "core"
triggers:
  - "new worker"
  - "new route"
  - "scaffold"
  - "observability"
  - "telemetry"
  - "logging"
  - "posthog"
  - "sentry"
  - "tracing"
paths:
  - "src/worker/**"
  - "workers/**"
  - "apps/*/src/worker/**"
  - "wrangler.toml"
  - "wrangler.jsonc"
---

# Production Observability Default-On

Design operational visibility when scaffolding a Worker. Assign each signal one owner. Record its purpose, consent requirement, sample rate, retention, release and destination.

## Capture policy

- Exclude authentication, handoffs, connector payloads, credentials and private requests from passive logs, traces, replay and console capture.
- Disable automatic capture where exclusions cannot be verified. Configure query redaction, Logpush, tail consumers and each SDK independently.
- Project typed allowlisted fields before export. Use route templates, operation names, bounded timing and result codes and release identifiers.
- Exclude raw URLs, headers, private identifiers, prompts, answers, financial data and provider payloads. Generate correlation in trusted code.
- Bound sampling, retry, retention and spooling. Scrub before enqueueing and restrict forwarding to approved receivers.

## Product analytics

- Start with consent denied where applicable. Check autocapture, flags, session replay, proxy traffic, tags and delayed delivery after denial or withdrawal.
- PostHog owns approved activation events and experiments. Disable passive collection on sensitive screens and verify replay separately.
- GA4 and GTM share one consent-aware pageview path where approved. Check for duplicate submissions and transmissions before consent.

## Operational providers

- Cloudflare owns aggregate Worker health. Enable OTLP and structured exceptions only after verifying safe fields and explicit destinations.
- Use `@sentry/cloudflare` server-side on Workers. Verify SDK scrubbing, sampling, release attribution and propagation. Keep the browser SDK disabled.

## Model telemetry

- Use the shared Langfuse wrapper with a 2500ms timeout, three-strike breaker and fail-open behavior. Spool only minimized data on supported runtimes.
- Allowlist route, token, timing, cost and evaluation summaries. Treat raw inputs and outputs as sensitive and exclude them by default.
- For product calls through AI Gateway, verify logging, caching, Logpush and provider retention before transmitting data. Keep internal subscription clients separate.

## Release checks

- Compare build and deployed settings for invocation logs, traces, Issues, retention, consumers and destinations. Record budget and rollback evidence.
- Verify a sanitized synthetic marker in each enabled destination. Confirm prohibited fields and private-route markers remain absent with sampling controlled.
- Distinguish submission from ingestion. Identify unverified destinations and check primary outcomes during exporter failure.

See the [implementation reference](../reference/production-observability-default-on.md) and [Workers tracing skill](../13-observability-and-growth/workers-tracing-otlp.md).
