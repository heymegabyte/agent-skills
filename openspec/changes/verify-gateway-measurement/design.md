# Verify the measurement against the gateway

The old benchmark counted formatter output without the server's search heading or pagination. It discarded one search and added a fixed allowance without an observed payload.

The local client now measures the advertised definitions and actual first responses. A separate stdio test checks these observations. The exported measure function is asynchronous. Existing byte and token fields remain available.

## Section research

### mcp-servers/skills-gateway-mcp/mcp-server/src/measure.ts

- Lines 1–27. Scope the estimate to tool definitions and text. Resolve the compiled CLI location using a file URL. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [url](https://nodejs.org/api/url.html).
- Lines 28–63. Keep invocation arguments, status and pagination separately identifiable in the report. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [json](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify).
- Lines 64–88. Count UTF-8 bytes and round up once per component. Fail if a source cannot be read or its size changes. [byte](https://nodejs.org/api/buffer.html), [math](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/ceil), [fs](https://nodejs.org/api/fs.html).
- Lines 89–103. Require a text response. Distinguish recognized misses from unexpected tool failures and check for more pages. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [client](https://github.com/modelcontextprotocol/typescript-sdk/blob/v1.x/src/client/index.ts).
- Lines 104–129. Connect the client and server locally, list tools and measure every probe. Close both ends on failure or success. [memory](https://github.com/modelcontextprotocol/typescript-sdk/blob/v1.x/src/inMemory.ts), [life](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle), [client](https://github.com/modelcontextprotocol/typescript-sdk/blob/v1.x/src/client/index.ts).
- Lines 130–157. Reserve null for unavailable comparisons and preserve signed deltas. Token estimates vary with the model. [token](https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them), [json](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify).
- Lines 158–174. Surface query, misses, pagination and unavailable comparisons to terminal users. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [token](https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them).
- Lines 175–193. Parse options strictly, write complete JSON and let pending output drain before process exit. [args](https://nodejs.org/api/util.html), [proc](https://nodejs.org/api/process.html), [fs](https://nodejs.org/api/fs.html), [url](https://nodejs.org/api/url.html).

### mcp-servers/skills-gateway-mcp/mcp-server/src/measure.test.ts

- Lines 1–18. Isolate each fixture in a temporary checkout and clean it after the test. [fs](https://nodejs.org/api/fs.html), [test](https://nodejs.org/api/test.html).
- Lines 19–33. Exercise non-ASCII text, complete rule bytes, normalized skill metadata and a paginated load. [byte](https://nodejs.org/api/buffer.html), [json](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 34–58. Cross-check every probe against an independent stdio client and verify negative savings. [transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), [client](https://github.com/modelcontextprotocol/typescript-sdk/blob/v1.x/src/client/index.ts), [math](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/ceil).
- Lines 59–71. Prove empty or unrelated documents cannot earn a successful comparison. [token](https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them), [test](https://nodejs.org/api/test.html).
- Lines 72–92. Compare CLI output with on-disk JSON and reject unknown options and failed writes. [child](https://nodejs.org/api/child_process.html), [args](https://nodejs.org/api/util.html), [fs](https://nodejs.org/api/fs.html).

### mcp-servers/skills-gateway-mcp/mcp-server/TOKEN-BUDGET.md

- Lines 1–7. State the approximation and its limits. [byte](https://nodejs.org/api/buffer.html), [token](https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them).
- Lines 8–30. Reproduce with locked dependencies, a local checkout and explicit output. [npm](https://docs.npmjs.com/cli/v11/commands/npm-ci), [fs](https://nodejs.org/api/fs.html).
- Lines 31–42. Separate normalized metadata, raw Markdown and the serialized index. [json](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify), [byte](https://nodejs.org/api/buffer.html).
- Lines 43–58. Explain the four inputs, continuation markers and exclusions. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 59–70. Explain scenario comparisons, nulls and why model billing requires separate evidence. [token](https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them), [math](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/ceil).

## External boundary

Estimates exclude wire framing, follow-up requests and model-specific tokenization. No remote inference, network traffic or live billing data is needed.
