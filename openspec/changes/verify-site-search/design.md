# Current site search

The prior example put filters at the top level, trusted a caller-provided site ID and read a results field from AI Search. The revised adapter reads ranked chunk keys and resolves them against the site's current D1 projection. A generated unique key permits indexed lookups. Missing pages stay absent, even while an older upload remains searchable upstream.

## Section research

### 06-build-and-slice-loop/site-search.md

- Lines 1–11. Choose retrieval based on measured corpus and plan needs. [limits](https://developers.cloudflare.com/ai-search/platform/limits-pricing/), [search](https://developers.cloudflare.com/ai-search/api/search/workers-binding/).
- Lines 12–23. Bind the namespace and select a configured instance on the server. [binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/ai-search/), [namespaces](https://developers.cloudflare.com/ai-search/api/namespaces/workers-binding/), [instance](https://developers.cloudflare.com/ai-search/api/instances/workers-binding/).
- Lines 24–43. Use a generated revision key and a unique current row per slug. [gen](https://developers.cloudflare.com/d1/reference/generated-columns/), [sqlgen](https://www.sqlite.org/gencol.html), [strict](https://www.sqlite.org/stricttables.html).
- Lines 44–59. Configure hybrid indexing and declare the site field before uploading. [instance](https://developers.cloudflare.com/ai-search/api/instances/workers-binding/), [metadata](https://developers.cloudflare.com/ai-search/configuration/indexing/metadata/), [replicas](https://developers.cloudflare.com/d1/best-practices/read-replication/).
- Lines 60–71. Verify item identity and completed status before accepting an upload. [items](https://developers.cloudflare.com/ai-search/api/items/workers-binding/), [metadata](https://developers.cloudflare.com/ai-search/configuration/indexing/metadata/).
- Lines 72–84. Place equality filters and the bounded candidate count under retrieval. [search](https://developers.cloudflare.com/ai-search/api/search/workers-binding/), [filter](https://developers.cloudflare.com/ai-search/configuration/retrieval/filtering/).
- Lines 85–99. Join unique candidate keys in order using one prepared statement. [sql](https://developers.cloudflare.com/d1/worker-api/prepared-statements/), [join](https://www.sqlite.org/json1.html), [optimizer](https://sqlite.org/optoverview.html), [gen](https://developers.cloudflare.com/d1/reference/generated-columns/).
- Lines 100–106. Separate publication from indexing and reconcile repeats or withdrawals. [flags](https://developers.cloudflare.com/queues/reference/delivery-guarantees/), [items](https://developers.cloudflare.com/ai-search/api/items/workers-binding/), [search](https://developers.cloudflare.com/ai-search/api/search/workers-binding/).
- Lines 107–112. Expose validated input and consistent results through two adapters. [hono](https://hono.dev/docs/api/context), [zod](https://zod.dev/api), [statusCodes](https://www.rfc-editor.org/rfc/rfc9110.html), [mcp](https://developers.cloudflare.com/ai-search/api/search/mcp/), [mcpTools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 113–118. Keep keyboard focus, asynchronous feedback and request cancellation predictable. [dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [status](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html), [abort](https://developer.mozilla.org/en-US/docs/Web/API/AbortController/abort).
- Lines 119–123. Benchmark boosts and restrict federation to approved instances. [boost](https://developers.cloudflare.com/ai-search/configuration/retrieval/boosting/), [search](https://developers.cloudflare.com/ai-search/api/search/workers-binding/).

### tests/site-search.test.mjs

- Lines 1–10. Extract executable blocks and avoid runtime dependencies. [node](https://nodejs.org/api/test.html), [sqlite](https://nodejs.org/api/sqlite.html).
- Lines 11–35. Exercise the binding declaration, metadata and failed indexing. [binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/ai-search/), [instance](https://developers.cloudflare.com/ai-search/api/instances/workers-binding/), [items](https://developers.cloudflare.com/ai-search/api/items/workers-binding/).
- Lines 36–89. Run exact SQL against local SQLite and verify ranked results across sites and revisions. [sqlite](https://nodejs.org/api/sqlite.html), [sql](https://developers.cloudflare.com/d1/worker-api/prepared-statements/), [search](https://developers.cloudflare.com/ai-search/api/search/workers-binding/), [gen](https://developers.cloudflare.com/d1/reference/generated-columns/).
- Lines 90–104. Separate invalid requests and malformed responses from a valid empty search. [search](https://developers.cloudflare.com/ai-search/api/search/workers-binding/), [node](https://nodejs.org/api/test.html).

## External boundary

Local SQLite and simulated bindings demonstrate the examples. Hosted indexing, ranking quality, billing, real tenant configuration, accessibility and live MCP transport require separate verification.
