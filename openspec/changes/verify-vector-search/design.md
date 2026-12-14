# Replay immutable passages

Keep the text in D1 and give each new version a distinct ID. Use an ID-only Workflow event and check D1 on each attempt. Return a ranked list of source objects that can travel together into citation validation.

The fixture runs real SQLite and imports the distributed JavaScript. Its Workflow base class, step executor, AI, index and answer provider are substitutes. It cannot verify hosted mutation order, billing, relevance or the truth of a generated answer.

## Section research

### 05-architecture-and-stack/cf-rag-vectorize-pattern.md

- Lines 1–20. Separate retrieval and optional generation. [build-a-retrieval-augmented-generation-ai](https://developers.cloudflare.com/workers-ai/guides/tutorials/build-a-retrieval-augmented-generation-ai/), [embeddings](https://developers.cloudflare.com/vectorize/get-started/embeddings/).
- Lines 21–34. Limit the sample to one corpus and match input size to the model. [bge-base-en-v1.5](https://developers.cloudflare.com/workers-ai/models/bge-base-en-v1.5/), [limits](https://developers.cloudflare.com/vectorize/platform/limits/), [query-vectors](https://developers.cloudflare.com/vectorize/best-practices/query-vectors/).
- Lines 35–53. Validate identifiers and bind database reads. [limits](https://developers.cloudflare.com/vectorize/platform/limits/), [prepared-statements](https://developers.cloudflare.com/d1/worker-api/prepared-statements/).
- Lines 54–73. Resolve duplicate writes by primary key and retain retired IDs. RETURNING alone would only report changed rows. [lang_upsert.html](https://sqlite.org/lang_upsert.html), [lang_returning.html](https://sqlite.org/lang_returning.html), [prepared-statements](https://developers.cloudflare.com/d1/worker-api/prepared-statements/).
- Lines 74–87. Validate the entire dense vector before sending a query or mutation. [bge-base-en-v1.5](https://developers.cloudflare.com/workers-ai/models/bge-base-en-v1.5/), [query-vectors](https://developers.cloudflare.com/vectorize/best-practices/query-vectors/).
- Lines 88–98. Check current state again after a vector upsert. [client-api](https://developers.cloudflare.com/vectorize/reference/client-api/), [insert-vectors](https://developers.cloudflare.com/vectorize/best-practices/insert-vectors/).
- Lines 99–117. Replay from the durable row and distinguish mutation acceptance from visibility. [rules-of-workflows](https://developers.cloudflare.com/workflows/build/rules-of-workflows/), [workers-api](https://developers.cloudflare.com/workflows/build/workers-api/), [guide](https://developers.cloudflare.com/workflows/get-started/guide/), [client-api](https://developers.cloudflare.com/vectorize/reference/client-api/).
- Lines 118–145. Match results by key because SQL output without ordering is unspecified. [query-vectors](https://developers.cloudflare.com/vectorize/best-practices/query-vectors/), [lang_select.html](https://sqlite.org/lang_select.html), [prepared-statements](https://developers.cloudflare.com/d1/worker-api/prepared-statements/).
- Lines 146–168. Use document blocks and an explicit response budget. Review gateway caching independently. [citations](https://platform.claude.com/docs/en/build-with-claude/citations), [create](https://platform.claude.com/docs/en/api/messages/create), [anthropic](https://developers.cloudflare.com/ai-gateway/usage/providers/anthropic/), [caching](https://developers.cloudflare.com/ai-gateway/features/caching/).
- Lines 169–188. Reject incomplete responses and unknown document references. [citations](https://platform.claude.com/docs/en/build-with-claude/citations), [create](https://platform.claude.com/docs/en/api/messages/create).
- Lines 189–214. Match bindings and model dimensions during setup and migration. [configuration](https://developers.cloudflare.com/workers/wrangler/configuration/), [guide](https://developers.cloudflare.com/workflows/get-started/guide/), [cli-commands](https://developers.cloudflare.com/vectorize/reference/cli-commands/), [bge-base-en-v1.5](https://developers.cloudflare.com/workers-ai/models/bge-base-en-v1.5/).

### tests/vector-search.test.mjs

- Lines 1–14. Extract modules from the published guide. [fs.html](https://nodejs.org/api/fs.html), [esm.html](https://nodejs.org/api/esm.html).
- Lines 15–48. Execute SQL in memory and reverse returned rows. [sqlite.html](https://nodejs.org/api/sqlite.html), [prepared-statements](https://developers.cloudflare.com/d1/worker-api/prepared-statements/), [lang_select.html](https://sqlite.org/lang_select.html).
- Lines 49–67. Replay the same write and retry a failed delete. [test.html](https://nodejs.org/api/test.html), [lang_upsert.html](https://sqlite.org/lang_upsert.html), [client-api](https://developers.cloudflare.com/vectorize/reference/client-api/).
- Lines 68–82. Exercise shuffled and stale matches. [assert.html](https://nodejs.org/api/assert.html), [query-vectors](https://developers.cloudflare.com/vectorize/best-practices/query-vectors/), [lang_select.html](https://sqlite.org/lang_select.html).
- Lines 83–93. Check malformed inputs and vector dimensions. [bge-base-en-v1.5](https://developers.cloudflare.com/workers-ai/models/bge-base-en-v1.5/), [assert.html](https://nodejs.org/api/assert.html).
- Lines 94–128. Simulate native source references and truncation. [create](https://platform.claude.com/docs/en/api/messages/create), [citations](https://platform.claude.com/docs/en/build-with-claude/citations).
- Lines 129–145. Exercise the configured class and retire during an asynchronous upsert. [guide](https://developers.cloudflare.com/workflows/get-started/guide/), [rules-of-workflows](https://developers.cloudflare.com/workflows/build/rules-of-workflows/), [client-api](https://developers.cloudflare.com/vectorize/reference/client-api/), [esm.html](https://nodejs.org/api/esm.html).
