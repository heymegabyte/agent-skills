## Decisions

- Read only the first console argument of each [Tail Handler log](https://developers.cloudflare.com/workers/runtime-apis/handlers/tail/). Treat its contents as unknown until checked.
- Preserve one point per trace. Ignore malformed entries and keep looking for a valid summary in that trace.
- Require a project slug. Accept bounded ASCII identifiers for optional labels, and finite nonnegative numbers for metrics. Keep empty columns and zero defaults for omitted optional fields.
- Never forward extra fields. Producers must emit public operational identifiers only. Validation cannot identify every credential disguised as an identifier.
- The [Analytics Engine limits](https://developers.cloudflare.com/analytics/analytics-engine/limits/) allow 250 writes per invocation. Stop at that count, counting only valid summaries.
- Use the [synchronous write API](https://developers.cloudflare.com/analytics/analytics-engine/get-started/) and preserve the index and column order. Verify the binding with generated Worker types in the consuming project.

## Verification

Run the template through Node's TypeScript support with a recording binding. Cover unrelated traces, malformed data, private extras, value boundaries, fallback to a later log, column order and the write limit. Type-check the standalone template in strict mode.
