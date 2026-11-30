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

Design operational visibility and analytics when scaffolding a Worker. Assign each signal one owner and document its class, consent requirement, sampling, retention, release correlation, and destination. Activate collection only after verifying the configured surface and exporter.

## Capture policy

- Exclude authentication callbacks and handoffs, private requests, connector payloads, and credential handling from passive logging, tracing, replay, and body or console capture. If automatic capture cannot exclude or sanitize these paths, disable it for the Worker. Set query-string redaction explicitly where supported and check Logpush, tail consumers, remote exporters, and SDK defaults independently.
- Project typed allowlisted event fields before export. Use static operation names and route patterns, bounded result and timing values, and a deployment-wide release identifier. Exclude raw URLs, query strings, headers, private identifiers and names, prompts, answers, financial data, and provider payloads. Generate correlation in trusted code and propagate only to approved receivers.
- Separate service health from product analytics. Use Cloudflare aggregate counters or equivalent for approved service operations. A successful call to a binding establishes submission. Use an authorized synthetic marker and inspect the destination to verify ingestion and queryability.
- Start with consent denied where applicable. Test autocapture, feature-flag requests, session replay, tags, proxy traffic, and queued delivery after denial or withdrawal. A redactor or opt-out on one exporter offers no evidence about another.
- Choose bounded sampling and admission based on volume, risk, and budget. Remove sensitive diagnostics before retrying or spooling. Integrate outside the request hot path with bounded lifecycle and truthful failure states.

## Provider responsibilities

- **Cloudflare** owns Worker health and approved operational counters. Enable OTLP and structured exceptions only on verified surfaces with safe fields and explicit destinations.
- **PostHog** owns approved product activation events and experiments. Keep passive capture off on sensitive screens and enable consented replay only where separately verified.
- **GA4 / GTM** own acquisition attribution through one consent-aware pageview mechanism.
- **Sentry** uses `@sentry/cloudflare` for eligible server-side exceptions with request and trace context scrubbed at the exporter. Verify the installed SDK's data collection and trace propagation options. Do not add the browser SDK as a default.
- **Langfuse** owns permitted model telemetry. Use allowlisted model route, token, timing, cost and evaluation summaries. Raw prompts and answers require their own explicit approved purpose and privacy controls. Use the supported shared fail-open wrapper with a 2500ms timeout and three-strike breaker, and spool only sanitized data where the runtime supports it.
- **Cloudflare AI Gateway** owns model routing. Verify gateway logging, caching, Logpush and downstream provider retention separately before sending private input.

## Release checks

Compare normalized build settings with the deployed version and Workers settings, including invocation logging, traces, Issues, persistence, tail consumers and destinations. Test auth and private routes with safe synthetic canaries and confirm that prohibited traffic is absent. Record positive query receipts for enabled destinations, alongside consent, sampling, budget and rollback evidence. Explicitly report any destination that remains unverified.

See the [implementation reference](../reference/production-observability-default-on.md) and [Workers tracing skill](../13-observability-and-growth/workers-tracing-otlp.md).
