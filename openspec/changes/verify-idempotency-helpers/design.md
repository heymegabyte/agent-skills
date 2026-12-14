## Decisions

The module keeps the v7 generator default for existing callers. The provider guidance explicitly selects v4. Monotonicity is per module instance. The timestamp can be ahead of the physical clock after counter exhaustion.

The local header contract accepts a structured string or a legacy bare key. It rejects ambiguous combined values. HTTP errors expose only a fixed reason. The cache retains the hit discriminator for JSON null. Explicit renewal is best effort for immutable records. To retain the former sliding window, pass 86400 explicitly.

Node 24 failed to import constructor parameter properties and standalone TypeScript lacked Vitest ambient declarations. The source now uses erasable types and external tests. The offline suite covers the former in-source cases, clock regressions, malformed inputs and failed reads. No provider account or real D1 service was used.

## Section review

### template/utils/idempotency.ts

- Lines 1–9. Separate request identity, replay and serialization. [HTTPAPI draft 09](https://www.ietf.org/archive/id/draft-ietf-httpapi-idempotency-key-header-09.html) [KV consistency](https://developers.cloudflare.com/kv/concepts/how-kv-works/) [Durable Objects](https://developers.cloudflare.com/durable-objects/concepts/what-are-durable-objects/)
- Lines 10–22. Retain typed missing-key errors using erasable fields. [Node TypeScript](https://nodejs.org/api/typescript.html) [HTTPAPI draft 09](https://www.ietf.org/archive/id/draft-ietf-httpapi-idempotency-key-header-09.html)
- Lines 23–37. Preserve invalid-key details while keeping supplied values out of error messages. [HTTP fields](https://www.rfc-editor.org/rfc/rfc9110.html#section-5.5) [Node TypeScript](https://nodejs.org/api/typescript.html)
- Lines 38–52. Preserve KV operation context and falsy exception causes. [Error cause](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause) [KV reads](https://developers.cloudflare.com/kv/api/read-key-value-pairs/)
- Lines 53–59. Preserve the default version and document explicit opaque keys. [Stripe idempotency](https://docs.stripe.com/api/idempotent_requests) [RFC 9562](https://www.rfc-editor.org/rfc/rfc9562.html)
- Lines 60–67. Restrict the guard to the request method, header and JSON response interfaces. [HonoRequest](https://hono.dev/docs/api/request) [Hono context](https://hono.dev/docs/api/context)
- Lines 68–76. Keep KV text and null separate and discriminate cached null from a miss. [KV reads](https://developers.cloudflare.com/kv/api/read-key-value-pairs/) [KV writes](https://developers.cloudflare.com/kv/api/write-key-value-pairs/)
- Lines 77–94. Enforce local byte budget and validate version and variant in canonical text. [Stripe idempotency](https://docs.stripe.com/api/idempotent_requests) [UUID text](https://www.rfc-editor.org/rfc/rfc9562.html#section-4)
- Lines 95–101. Use the native secure version 4 generator. [Web Crypto](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID) [Workers crypto](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/)
- Lines 102–130. Use a seeded counter with an overflow guard, logical milliseconds and fresh random bits in each v7 result. [RFC 9562](https://www.rfc-editor.org/rfc/rfc9562.html) [Worker clocks](https://developers.cloudflare.com/workers/runtime-apis/performance/) [Workers crypto](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/)
- Lines 131–145. Validate generated keys including prefixes. Use the provider format at delivery time. [HTTPAPI draft](https://www.ietf.org/archive/id/draft-ietf-httpapi-idempotency-key-header-09.html) [Stripe](https://docs.stripe.com/api/idempotent_requests)
- Lines 146–170. Preserve quoted spaces and valid escapes. Reject extra quotes, merged values and controls. [RFC 9651](https://www.rfc-editor.org/rfc/rfc9651.html#section-4.2.5) [HTTP fields](https://www.rfc-editor.org/rfc/rfc9110.html#section-5.5)
- Lines 171–190. Preserve the local method policy and return distinct missing and invalid responses. [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110.html) [HonoRequest](https://hono.dev/docs/api/request) [Hono context](https://hono.dev/docs/api/context)
- Lines 191–201. Keep KV lookup separate from atomic business coordination. [KV consistency](https://developers.cloudflare.com/kv/concepts/how-kv-works/) [Durable Objects](https://developers.cloudflare.com/durable-objects/concepts/what-are-durable-objects/)
- Lines 202–214. Validate key byte limits and minimum expiration before I/O. [KV writes](https://developers.cloudflare.com/kv/api/write-key-value-pairs/) [KV limits](https://developers.cloudflare.com/kv/platform/limits/) [UTF-8 encoding](https://developer.mozilla.org/en-US/docs/Web/API/TextEncoder/encode)
- Lines 215–222. Decode before renewal and preserve read and JSON errors. [JSON parsing](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse) [Error cause](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause) [KV reads](https://developers.cloudflare.com/kv/api/read-key-value-pairs/)
- Lines 223–231. Avoid writes during ordinary reads. Reserve best-effort refresh for explicit TTLs. [KV writes](https://developers.cloudflare.com/kv/api/write-key-value-pairs/) [KV consistency](https://developers.cloudflare.com/kv/concepts/how-kv-works/)

### tests/idempotency-helpers.test.mjs

- Lines 1–8. Replace in-source test dependencies with the native test runner and real template imports. [Node tests](https://nodejs.org/api/test.html) [Node TypeScript](https://nodejs.org/api/typescript.html) [Vitest](https://vitest.dev/guide/in-source.html)
- Lines 9–23. Cover variant, version, casing, malformed strings and generator defaults. [RFC 9562](https://www.rfc-editor.org/rfc/rfc9562.html) [Assertions](https://nodejs.org/api/assert.html)
- Lines 24–39. Freeze time and exercise counter overflow and rollback in an isolated module. [Mock timers](https://nodejs.org/api/test.html#dates) [RFC 9562](https://www.rfc-editor.org/rfc/rfc9562.html)
- Lines 40–50. Verify prefix budgets and reject unsupported formats. [Stripe idempotency](https://docs.stripe.com/api/idempotent_requests) [HTTP fields](https://www.rfc-editor.org/rfc/rfc9110.html#section-5.5)
- Lines 51–61. Exercise both accepted header forms and malformed input. [RFC 9651](https://www.rfc-editor.org/rfc/rfc9651.html#section-4.2.5) [HTTPAPI draft 09](https://www.ietf.org/archive/id/draft-ietf-httpapi-idempotency-key-header-09.html)
- Lines 62–81. Assert method behavior, typed status and response privacy using local contexts. [Hono context](https://hono.dev/docs/api/context) [HonoRequest](https://hono.dev/docs/api/request)
- Lines 82–90. Distinguish cached JSON scalars from misses and check zero ordinary writes. [JSON parsing](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse) [KV reads](https://developers.cloudflare.com/kv/api/read-key-value-pairs/)
- Lines 91–101. Check the TTL boundary and renewal failures with a synthetic namespace. [KV limits](https://developers.cloudflare.com/kv/platform/limits/) [KV writes](https://developers.cloudflare.com/kv/api/write-key-value-pairs/)
- Lines 102–118. Require typed read failures with original causes and no writes. [Assertions](https://nodejs.org/api/assert.html) [Error cause](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause)
- Lines 119–136. Execute the documented SQL locally and check duplicate IDs and the timestamp default. [Node SQLite](https://nodejs.org/api/sqlite.html) [SQLite tables](https://www.sqlite.org/lang_createtable.html) [SQLite time](https://www.sqlite.org/lang_datefunc.html)

### rules/uuid-version-discipline.md

- Lines 1–23. Retain frontmatter, routing and one canonical helper path. [Front matter](https://jekyllrb.com/docs/front-matter/) [Node TypeScript](https://nodejs.org/api/typescript.html)
- Lines 24–36. Choose identifiers by ownership and ordering requirements. Preserve provider IDs for redelivery. [RFC 9562](https://www.rfc-editor.org/rfc/rfc9562.html) [Stripe](https://docs.stripe.com/api/idempotent_requests) [ULID](https://github.com/ulid/spec)
- Lines 37–50. Document local clock semantics and avoid unsupported database performance percentages. [RFC 9562](https://www.rfc-editor.org/rfc/rfc9562.html) [Worker clocks](https://developers.cloudflare.com/workers/runtime-apis/performance/) [SQLite indexes](https://www.sqlite.org/queryplanner.html)
- Lines 51–57. Distinguish random identifiers, retry identity and authorization. [UUID security](https://www.rfc-editor.org/rfc/rfc9562.html#section-8) [Stripe idempotency](https://docs.stripe.com/api/idempotent_requests) [KV consistency](https://developers.cloudflare.com/kv/concepts/how-kv-works/)
- Lines 58–62. Validate canonical versions and variant bits at schema boundaries. [UUID text](https://www.rfc-editor.org/rfc/rfc9562.html#section-4) [Zod formats](https://zod.dev/api)
- Lines 63–74. Use an explicit primary key and integer timestamp without rewriting existing IDs. [D1 SQL](https://developers.cloudflare.com/d1/sql-api/sql-statements/) [SQLite tables](https://www.sqlite.org/lang_createtable.html) [SQLite time](https://www.sqlite.org/lang_datefunc.html) [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/)
- Lines 75–80. Avoid non-cryptographic random generation and cross-worker ordering assumptions. [Workers crypto](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/) [KV consistency](https://developers.cloudflare.com/kv/concepts/how-kv-works/)
- Lines 81–85. Link the local schema, residency and retry policies. [Zod formats](https://zod.dev/api) [D1 SQL](https://developers.cloudflare.com/d1/sql-api/sql-statements/) [HTTPAPI draft 09](https://www.ietf.org/archive/id/draft-ietf-httpapi-idempotency-key-header-09.html)
