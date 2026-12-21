## Public outcomes

- The earlier [HTTP review](../fix-hardened-http-results/design.md) describes historical behavior. Its raw error payload contract is superseded by this change.
- Keep HTTP status and a fixed code. Do not send exception strings or diagnostics to clients. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html).
- Preserve existing route construction and successful JSON. Each deployable package carries the exact forge helper. Request tests compare helper bytes.
- Keep the deadline active after headers. [Fetch cancellation](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#canceling_a_request) and [Node signals](https://nodejs.org/api/globals.html#static-method-abortsignaltimeoutdelay).
- The response budget covers decoded stream bytes. Argument size measures serialized UTF-8 after the SDK receives the request. Neither bounds total process memory.
- Test every listed handler with mocked HTTP, invalid JSON, rejected fetch, unexpected fields and multibyte inputs. The timed stream test exercises a pending read.
- Build the seven packages separately and use the SDK over stdio with fetch replaced before boot. No live provider acceptance, credentials or mutations are involved.

## Source review

### openspec/changes/fix-hardened-http-results/specs/hardened-http-results/spec.md

- Lines 1–19. Retain the tool error flag while replacing diagnostic bodies with status. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools#error-handling).

### bin/forge-skill-from-openapi.mjs

- Lines 803–887. Preserve request serialization, validate hardened input bytes and keep response reads inside the deadline. [Encoding](https://developer.mozilla.org/en-US/docs/Web/API/TextEncoder/encode).
- Lines 1308–1324. Report byte units consistently in the CLI. [Encoding](https://developer.mozilla.org/en-US/docs/Web/API/TextEncoder/encode).

### tests/mcp-requests.test.mjs

- Lines 1–50. Select every registered operation and check the response helper against the template. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 51–83. Separate validation from transport and decoding failures. [Zod](https://zod.dev/basics).
- Lines 84–128. Verify method, route and request data against existing provider fixtures. [Fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch).

### tests/mcp-http-results.test.mjs

- Lines 1–55. Distinguish decoding from HTTP status for every listed operation. [Fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch).
- Lines 56–76. Trigger cancellation after a reader requests its first chunk. [Streams](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read).

### tests/recording-server.mjs

- Lines 1–33. Expose the request signal to fixtures and load shared helpers only for importing handlers. [Node](https://nodejs.org/api/globals.html).

### tests/mcp-golden.test.mjs

- Lines 1–50. Assert the public error envelope independently of upstream mocks. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 96–112. Check request counts on both sides of the size limit. [Encoding](https://developer.mozilla.org/en-US/docs/Web/API/TextEncoder/encode).

### tests/openapi-forge.test.mjs

- Lines 62–76. Generate a real hardened handler and exercise the UTF-8 input cap. [Encoding](https://developer.mozilla.org/en-US/docs/Web/API/TextEncoder/encode).

### mcp-servers/bitwarden-hardened-mcp/mcp-server/src/index.ts

- Lines 1–9. Import the shared response functions in this independently compiled package. [Node](https://nodejs.org/api/globals.html).
- Lines 571–1264. All 28 bitwarden tools use fixed public errors and the shared decoder. [Provider](https://bitwarden.com/help/public-api/) and [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/bitwarden-hardened-mcp/mcp-server/src/mcp-error-response.ts

- Lines 1–99. Preserve successful JSON with fixed failure envelopes. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 100–151. Cancel unwanted streams and bound reads before UTF-8 decoding. [Streams](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read).

### mcp-servers/bitwarden-hardened-mcp/evals/errors.json

- Lines 1–51. Retain distinct fixture errors while checking public status and code. [Provider](https://bitwarden.com/help/public-api/).

### mcp-servers/bitwarden-hardened-mcp/README.md

- Lines 24–27. Document the byte limits, timeout and client migration. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/github-hardened-mcp/mcp-server/src/index.ts

- Lines 1–9. Import the shared response functions in this independently compiled package. [Node](https://nodejs.org/api/globals.html).
- Lines 2630–4199. All 57 github tools use fixed public errors and the shared decoder. [Provider](https://docs.github.com/en/rest/using-the-rest-api/troubleshooting-the-rest-api) and [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/github-hardened-mcp/mcp-server/src/mcp-error-response.ts

- Lines 1–99. Preserve successful JSON with fixed failure envelopes. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 100–151. Cancel unwanted streams and bound reads before UTF-8 decoding. [Streams](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read).

### mcp-servers/github-hardened-mcp/evals/failures.json

- Lines 1–57. Retain distinct fixture errors while checking public status and code. [Provider](https://docs.github.com/en/rest/using-the-rest-api/troubleshooting-the-rest-api).

### mcp-servers/github-hardened-mcp/README.md

- Lines 23–26. Document the byte limits, timeout and client migration. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/openai-hardened-mcp/mcp-server/src/index.ts

- Lines 1–9. Import the shared response functions in this independently compiled package. [Node](https://nodejs.org/api/globals.html).
- Lines 1572–1872. All 12 openai tools use fixed public errors and the shared decoder. [Provider](https://platform.openai.com/docs/guides/error-codes) and [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/openai-hardened-mcp/mcp-server/src/mcp-error-response.ts

- Lines 1–99. Preserve successful JSON with fixed failure envelopes. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 100–151. Cancel unwanted streams and bound reads before UTF-8 decoding. [Streams](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read).

### mcp-servers/openai-hardened-mcp/evals/failures.json

- Lines 1–63. Retain distinct fixture errors while checking public status and code. [Provider](https://platform.openai.com/docs/guides/error-codes).

### mcp-servers/openai-hardened-mcp/README.md

- Lines 23–26. Document the byte limits, timeout and client migration. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/resend-hardened-mcp/mcp-server/src/index.ts

- Lines 1–9. Import the shared response functions in this independently compiled package. [Node](https://nodejs.org/api/globals.html).
- Lines 1679–3726. All 83 resend tools use fixed public errors and the shared decoder. [Provider](https://resend.com/docs/api-reference/errors) and [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/resend-hardened-mcp/mcp-server/src/mcp-error-response.ts

- Lines 1–99. Preserve successful JSON with fixed failure envelopes. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 100–151. Cancel unwanted streams and bound reads before UTF-8 decoding. [Streams](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read).

### mcp-servers/resend-hardened-mcp/evals/failures.json

- Lines 1–55. Retain distinct fixture errors while checking public status and code. [Provider](https://resend.com/docs/api-reference/errors).

### mcp-servers/resend-hardened-mcp/README.md

- Lines 23–26. Document the byte limits, timeout and client migration. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/square-hardened-mcp/mcp-server/src/index.ts

- Lines 1–9. Import the shared response functions in this independently compiled package. [Node](https://nodejs.org/api/globals.html).
- Lines 1173–2724. All 50 square tools use fixed public errors and the shared decoder. [Provider](https://developer.squareup.com/docs/build-basics/general-considerations/handling-errors) and [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/square-hardened-mcp/mcp-server/src/mcp-error-response.ts

- Lines 1–99. Preserve successful JSON with fixed failure envelopes. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 100–151. Cancel unwanted streams and bound reads before UTF-8 decoding. [Streams](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read).

### mcp-servers/square-hardened-mcp/evals/failures.json

- Lines 1–67. Retain distinct fixture errors while checking public status and code. [Provider](https://developer.squareup.com/docs/build-basics/general-considerations/handling-errors).

### mcp-servers/square-hardened-mcp/README.md

- Lines 23–26. Document the byte limits, timeout and client migration. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/stripe-hardened-mcp/mcp-server/src/index.ts

- Lines 1–9. Import the shared response functions in this independently compiled package. [Node](https://nodejs.org/api/globals.html).
- Lines 2519–3478. All 37 stripe tools use fixed public errors and the shared decoder. [Provider](https://docs.stripe.com/error-handling) and [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/stripe-hardened-mcp/mcp-server/src/mcp-error-response.ts

- Lines 1–99. Preserve successful JSON with fixed failure envelopes. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 100–151. Cancel unwanted streams and bound reads before UTF-8 decoding. [Streams](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read).

### mcp-servers/stripe-hardened-mcp/evals/errors.json

- Lines 1–58. Retain distinct fixture errors while checking public status and code. [Provider](https://docs.stripe.com/error-handling).

### mcp-servers/stripe-hardened-mcp/README.md

- Lines 23–26. Document the byte limits, timeout and client migration. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/twilio-hardened-mcp/mcp-server/src/index.ts

- Lines 1–9. Import the shared response functions in this independently compiled package. [Node](https://nodejs.org/api/globals.html).
- Lines 2352–3857. All 58 twilio tools use fixed public errors and the shared decoder. [Provider](https://www.twilio.com/docs/usage/twilios-response) and [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/twilio-hardened-mcp/mcp-server/src/mcp-error-response.ts

- Lines 1–99. Preserve successful JSON with fixed failure envelopes. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 100–151. Cancel unwanted streams and bound reads before UTF-8 decoding. [Streams](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read).

### mcp-servers/twilio-hardened-mcp/evals/failures.json

- Lines 1–59. Retain distinct fixture errors while checking public status and code. [Provider](https://www.twilio.com/docs/usage/twilios-response).

### mcp-servers/twilio-hardened-mcp/README.md

- Lines 23–26. Document the byte limits, timeout and client migration. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
