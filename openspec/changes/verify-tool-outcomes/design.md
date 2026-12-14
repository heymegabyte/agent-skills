## Decision

The JSON example swallowed parse failures and returned upstream text. Use a shared decoder for generated JSON operations. Confidence 0.95 for the tested responses. Non-JSON endpoints require their own handler. The size limit applies to incoming bytes, excluding the rendered result.

### template/utils/mcp-error-response.ts

- Lines 1–51 return typed text results or a serialization error. [MCP tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools).
- Lines 52–94 retain stable codes and avoid echoing raw errors. [Safe diagnostics](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 95–109 check status before parsing and recognize no-content responses. [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 110–131 count received bytes and release the stream reader. [Stream reads](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read).
- Lines 132–140 reject malformed UTF-8 and JSON. [Fatal decoding](https://developer.mozilla.org/en-US/docs/Web/API/TextDecoder/fatal).

### bin/forge-skill-from-openapi.mjs

- Lines 761–798 generate requests using a timeout that remains active while reading the body. [AbortSignal](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static).
- Lines 805–817 import the shared decoder in generated stdio servers. [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools).
- Lines 869–881 use the same decoder with the HTTP transport. [HTTP status](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok).
- Lines 1279–1281 copy the implementation in both generator modes. [File operations](https://nodejs.org/api/fs.html).

### reference/mcp-error-semantics.md

- Lines 1–14 separate protocol, execution and payload failures. [Tool errors](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 15–32 show the shipped interface and limits. [JSON parsing](https://developer.mozilla.org/en-US/docs/Web/API/Response/json).

### tests/tool-outcomes.test.ts

- Lines 1–35 verify scalars, empty statuses, malformed JSON and error responses. [HTTP status](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 36–53 check emitted results for unintended exception text and unsupported values. [Safe diagnostics](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 54–70 split a multibyte character at the byte limit. [UTF-8](https://developer.mozilla.org/en-US/docs/Web/API/TextDecoder/fatal).

### tests/mcp-requests.test.mjs

- Lines 1–43 install the generated helper into the existing local request fixture. [Test runner](https://nodejs.org/api/test.html).
- Lines 134–191 exercise generated stdio handlers in both modes. A local response replaces the upstream service. [Test isolation](https://nodejs.org/api/test.html).
