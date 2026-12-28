# Production observability implementation reference

Use the [canonical production observability rule](../rules/production-observability-default-on.md) to assign ownership and consent before wiring exporters.

## Workers serving mixed-sensitivity routes

If automatic capture cannot exclude private traffic, disable it at the Worker boundary. Verify these fields against the installed Wrangler schema and inspect the deployed settings separately.

```json
{
  "observability": {
    "enabled": false,
    "logs": { "enabled": false, "invocation_logs": false, "persist": false, "destinations": [] },
    "traces": { "enabled": false, "persist": false, "destinations": [] }
  }
}
```

Check query redaction, issue collection, Logpush, application SDKs and tail consumers independently. Do not infer their state from this fragment. Some configurations are omitted from the settings response when disabled. Retain the built settings and the live response as separate evidence. A settings change does not delete existing telemetry.

## Approved operational events

Use an explicit, bounded schema with static names and enumerated outcomes. A Cloudflare aggregate counter for an authorized redirect can carry the operation, outcome, Worker version and count. Construct it after authorization and drop it on sink failure without changing the response. A redirect establishes neither a destination arrival nor a count of distinct people.

Before adding structured logs, choose fixed classifications and fields. Avoid extra attribute maps, exception strings, resolved destinations, user identifiers, provider payloads and customer URLs. Span names should use static operation names. Verify inbound and outbound trace context independently of event redaction.

## Cloudflare AI Gateway payload verification

Apply the shared request-header controls for the selected route. With caching and payload collection disabled, verify the deployed gateway and its exporter configuration using a non-sensitive synthetic request. The collect-log and collect-log-payload headers govern gateway storage. AI Gateway Logpush can still export encrypted request and response bodies, independently of those headers. Keep payload export disabled for sensitive routes unless the destination, purpose and retention have explicit approval. Verify the downstream provider's retention separately. An unavailable gateway settings read leaves the live route unverified. [Cloudflare logging](https://developers.cloudflare.com/ai-gateway/observability/logging/) · [AI Gateway Logpush](https://developers.cloudflare.com/ai-gateway/observability/logging/logpush/)

## Destination verification

Create a scoped, non-sensitive synthetic event on the deployed release. Check whether each intended destination can actually query the released event. Record the release, dataset or project, timestamp window and accepted fields. Check denial, withdrawal, logs, exceptions and buffered delivery independently. Use the [Workers Logs documentation](https://developers.cloudflare.com/workers/observability/logs/workers-logs/) and [Analytics Engine SQL API](https://developers.cloudflare.com/analytics/analytics-engine/sql-api/) for current platform behavior.
