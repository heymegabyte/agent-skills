# Hardware-Aware Programming — implementation reference

Use the [runtime rule](../rules/hardware-aware-programming.md) to decide whether a particular request is safe to cache or combine.
Measure the original path and preserve its authorization, freshness and failure behavior.

## D1 and KV

- For an intentionally public catalog snapshot, key by environment, immutable publication revision, language and page. Validate records before serving them.
- Use KV only if a stale or missing entry is acceptable. Bound expiry and write rate. On cache failure, use a bounded authoritative read or return an explicit unavailable result.
- Never cache a user record under a global ID or make permission decisions from eventual replicas. Test cross-tenant separation and invalidation after changes.

## PostHog and background work

- Before scheduling anything, check the authorized purpose and consent state. Project only approved event names and fields into a typed payload.
- Use the configured regional client and a bounded timeout. Handle failed responses and rejected promises. Keep credentials and event contents out of failure logs.
- Use `ctx.waitUntil()` for best-effort delivery. A successful submission does not guarantee ingestion. Keep critical receipts in durable storage.

## R2 and Cache API

- Resolve only published, content-addressed assets from a trusted manifest. Reject unexpected paths and use an approved origin in cache keys.
- Honor variant headers, conditional requests and ranges. Bypass caching when these semantics are unsupported or the object exceeds the buffering budget.
- Populate the cache only after a successful public response. Avoid cloning large response streams to feed a slower cache writer.
- Test cache misses, unavailable storage, private requests, updated revisions and independent data centers.

## Per-request deduplication

For a single authorized public read, bind the loader to its complete input before sharing. Create this closure inside the request.
The loader must return validated immutable data. Bound the number of independent loaders per request.

```ts
export function sharePublicRead<T>(load: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | undefined;
  return () => {
    pending ??= Promise.resolve().then(load).finally(() => {
      pending = undefined;
    });
    return pending;
  };
}
```

Concurrent callers share the result, including failures. A later call after settlement retries normally.
Use a separate closure for any different representation or cancellation policy. Never share a response stream or a mutation.

## AI calls

- Reuse only approved deterministic reads with equivalent model, tool, argument, privacy and output contracts within one request.
- Keep independent generations, streaming responses, action-taking calls and per-user decisions separate.
- Verify gateway logging, cache isolation and retention independently. Compare measured token usage and quality before adopting an optimization.
