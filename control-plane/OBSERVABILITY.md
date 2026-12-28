# Control-plane observability

Every trace begins with the shared execution envelope and retains its execution,
correlation, idempotency, intent, authority, and trace identities across
Paperclip synchronization, OpenClaw, provider launch, source evidence, and
deployment receipts. Only allowlisted scalar attributes are exported.

OpenTelemetry export is bounded by a short timeout. Collector outage never
changes the execution outcome: sanitized spans are appended to a mode-0600 local
NDJSON receipt for later replay. Operators look up a run by `traceId` or
`correlationId`; private content, prompts, tool arguments, credentials, cookies,
and response bodies are prohibited.

Retain operational metadata only for the configured incident/evaluation window.
Evidence payloads remain in their authoritative stores and are referenced by
digest rather than copied into telemetry.
