---
last_reviewed: 2026-10-06
superseded_by: null
name: tail-worker-agent-observability
priority: 2
pack: infra
triggers: ["tail worker","long running task","agent telemetry","run telemetry"]
paths: ["concern:cloudflare-workers","concern:ai-features"]
---

# Tail Worker Agent Observability

Use a Tail Worker for approved post-invocation diagnostics on Workers Paid or Enterprise. Estimate consumer CPU costs and check whether built-in exporters already cover the need.

## Event contract

- Inspect the installed runtime types and configured producer. Handle batches, missing fields and non-HTTP events.
- Derive approved status, outcome, exceptions and timing where available. Do not assume every binding or dispatch appears in the payload.
- Emit explicit application fields for `project`, `skill`, `agent`, `run_id`, `phase`, `trace_id`, `model_route` and `result` where relevant.
- Record measured `duration_ms`, cost units and currency, deployment, request and rollback identifiers when available. Mark unknown values explicitly.

## Rules

- Redact at the producer and allowlist again at the consumer. Exclude prompts, private payloads, raw URLs, headers, cookies and exception details.
- Restrict access to tail configuration. Keep authoritative business and release records in durable application storage.
- Correlate approved product gateway and browser verification evidence with opaque run IDs. Index only reviewed summaries in authorized search corpora.
- Test a synthetic success, an exception and destination failure. Bound retries and batch sizes, track loss and verify delivery at the sink.
