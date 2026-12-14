## History contract

- [Bitemporal history](https://martinfowler.com/articles/bitemporal-history.html) distinguishes when a fact applied from when it became known. For one subject and predicate, ingest appends effective versions in order. Reject future or retrograde effective timestamps. An equal timestamp replaces the prior value at that boundary.
- Use inclusive starts and exclusive ends. The optional `asOfMs` selects effective time. The optional `knownAtMs` excludes later observations and hides later replacement metadata. Supplying only knowledge time also uses that time for effective selection.
- Omit both for current facts. Use `includeSuperseded` to request the history known by a given time. It excludes the effective time filter. Millisecond record timestamps advance at least one tick per accepted write, even if the host clock repeats.
- Preserve the existing JSON array. A separate [SQLite writer reservation](https://www.sqlite.org/lang_transaction.html) serializes cooperating processes with a [bounded wait](https://nodejs.org/api/sqlite.html#class-databasesync). Unique [fact IDs](https://nodejs.org/api/crypto.html#cryptorandomuuidoptions) no longer depend on the clock.
- Write a new sibling, [flush and close it](https://nodejs.org/api/fs.html#fsfsyncsyncfd), then [rename](https://man7.org/linux/man-pages/man2/rename.2.html) over the destination. Readers see one snapshot. Tests cover a failed rename and concurrent writers. Full power-loss durability, external writers and distributed filesystems are outside this contract.

## Local diagnostics

- The package tiers come from the repository contract. A template cannot establish installation, [telemetry delivery](https://opentelemetry.io/docs/collector/troubleshooting/) or [Cloudflare plan configuration](https://developers.cloudflare.com/waf/custom-rules/).
- [Voice fallback](https://developers.cloudflare.com/workers-ai/models/melotts/) and grant settings are configuration. The provider endpoints remain unverified. Requests are descriptors only and remaining credit requires supplied usage.
- A digest covers the exact block sequence and sorted tool names. It cannot verify [provider prefix matches](https://developers.openai.com/api/docs/guides/prompt-caching/) or [gateway caching](https://developers.cloudflare.com/ai-gateway/features/caching/). It omits tool definitions and other request fields.
- [Core Web Vitals](https://web.dev/articles/vitals) measure loading, interaction and stability. [FCP](https://web.dev/articles/fcp) and [TTFB](https://web.dev/articles/ttfb) are supporting diagnostics. Callers calculate the percentile before supplying values.
- Enforce [nonnegative numbers](https://json-schema.org/understanding-json-schema/reference/numeric) in the catalog. Provide [execution errors](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) for conflicting arguments and preserve the ledger on failure.
