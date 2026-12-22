# Workers tracing and OTLP export

Workers tracing can collect platform and outbound operation context. Inventory the exact request, error and trace fields the installed SDK and Worker runtime produce. Use the [production observability rule](../rules/production-observability-default-on.md) to decide which surfaces can enable capture.

For a mixed public and private Worker, use the [explicit disabled configuration](../reference/production-observability-default-on.md) when sensitive routes cannot be safely excluded. Query-string redaction is one control. Review hostnames, paths, attributes, exception context, Logpush and tail consumers independently.

On eligible Workers, choose approved destinations and a bounded sampling rate. Send static span names, sanitized operation outcomes and timing. Never forward caller traces, request URLs, credentials, raw prompts or provider payloads to an unrelated receiver. Ensure spans, exceptions, activation events, and model-use telemetry each have one owner.

Verify the destination binding in each environment. Use a synthetic request with a harmless marker to check export and redaction. A sampled-out request cannot demonstrate absence of sensitive attributes. Check a retained trace and inspect the exported fields directly.

During release, compare the resolved Wrangler config with deployed settings and verify an authorized synthetic trace at its destination. Confirm that sensitive fetches generate no prohibited data. Preserve aggregate operational health when automatic instrumentation is suppressed. Consult the [Cloudflare Workers observability documentation](https://developers.cloudflare.com/workers/observability/) for current settings and entitlements.
