---
last_reviewed: 2026-06-29
superseded_by: null
name: "structured-logging"
priority: 2
pack: "core"
triggers:
  - "log"
  - "logging"
  - "console.log"
  - "traceId"
  - "structured"
  - "observability"
  - "OTLP"
paths:
  - "src/worker/**"
  - "apps/*/src/**"
  - "worker/**"
  - "*.worker.ts"
---

# Structured Logging

Emit machine-parseable JSON for application logs. Treat freeform console messages as build-failing drift under [[drift-detection]].

## Required fields

- Include `level`, `ts` (Unix milliseconds), `msg` (bounded event description), `workerId`, `env` and a locally generated `requestId` or job execution ID.
- Include the actual `traceId` and `spanId` when tracing is active. Keep unrelated correlation IDs separate.
- Optional fields include finite `durationMs`, route template, HTTP method, status and a stable error code. Validate shape and lengths before export.

## Log levels

- Use trace and debug for gated diagnostics, info for routine outcomes and warn for recoverable issues.
- Use error for failed operations and fatal for unrecoverable failures. Default to info in production. Time-limit diagnostic overrides and retain redaction at every level.

## Worker-side implementation

- Use the project’s shared typed logger. Serialize once at the sink. Test that the collector receives fields rather than nested JSON strings.
- Forward sanitized error and fatal exceptions to Sentry once. Never recursively report exporter failure through the same exporter.

## Per-request traceId via Hono middleware

- Register request context before routes. Generate an internal request ID and expose it via typed Hono context variables.
- Use trusted tracing instrumentation to validate `traceparent`. At an untrusted boundary start a new trace according to the trust policy. Ignore malformed input.
- A W3C trace ID contains 32 lowercase hex digits and cannot be all zero. Never use it as an authorization or tenant key.

## PostHog event capture

- Include approved correlation fields only after consent, purpose and retention checks. Exclude raw user identifiers, URLs with sensitive parameters and session material.

## PII handling

- Allowlist fields before formatting. Apply [[pii-handling-discipline]] to errors, tags, nested objects, breadcrumbs, attributes and fallback logs.
- Remove secrets, bodies, cookies and authorization headers. Sanitize control characters. Treat hashing and regex masking as incomplete privacy controls.
- Verify with synthetic sensitive markers and a positive event. Inspect every enabled sink and retention policy.

## Anti-patterns (build-fail drift)

Avoid raw exception dumps, freeform messages, shared mutable request context, unbounded labels and logging every hot-loop iteration. Sample diagnostics without losing mandatory audit events.

## Workers Tracing OTLP field mapping

- Configure the correct destination and signal. Check the deployed binding, delivery and sampling independently for logs and traces.
- Map message to Body, level to SeverityText and SeverityNumber, and milliseconds to nanosecond timestamps using lossless conversion. Map trace and span IDs to native fields.

## Sentry severity mapping

- Sentry event levels use strings. Map trace and debug to debug, warn to warning, and retain info, error and fatal where supported.
- For [OpenTelemetry log records](https://opentelemetry.io/docs/specs/otel/logs/data-model/), use base severity numbers 1, 5, 9, 13, 17 and 21 for trace, debug, info, warn, error and fatal respectively.

## See also

Use `reference/structured-logging.md` as an example subject to the redaction and trust checks above. See [[production-observability-default-on]] and [[contract-first-ai]].
