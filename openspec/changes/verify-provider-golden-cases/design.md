## Boundary

The source checkout runs reviewed code with a recording fetch. No HTTP request leaves the test. The local transport and provider API are separate contracts. The examples use synthetic responses and historical identifiers. They cannot establish current account access, pricing or model availability.

## Section review

### mcp-servers/github-mcp/evals/github-golden.json

- Lines 1–17. Check advertised names and count before invoking tools. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) [Node tests](https://nodejs.org/api/test.html)
- Lines 18–56. Look up the example user. [Provider reference](https://docs.github.com/en/rest/users/users) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- Lines 57–98. Keep owner and repository out of the issue body. [Provider reference](https://docs.github.com/en/rest/issues/issues) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- Lines 99–123. Surface authentication failure on deletion. [Provider reference](https://docs.github.com/en/rest/repos/repos) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- Lines 124–223. Preserve the state filter and require a pull request. [Provider reference](https://docs.github.com/en/rest/pulls/pulls) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)

### mcp-servers/openai-mcp/evals/openai-golden.json

- Lines 1–17. Check advertised names and count before invoking tools. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) [Node tests](https://nodejs.org/api/test.html)
- Lines 18–89. Replay a historical chat envelope. [Provider reference](https://platform.openai.com/docs/api-reference/chat/create) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- Lines 90–122. Require the list discriminator. [Provider reference](https://platform.openai.com/docs/api-reference/models/list) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- Lines 123–228. Require a nonempty embedding response. [Provider reference](https://platform.openai.com/docs/api-reference/embeddings/create) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- Lines 229–257. Report an absent file as a tool error. [Provider reference](https://platform.openai.com/docs/api-reference/files/delete) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)

### mcp-servers/square-mcp/evals/square-golden.json

- Lines 1–17. Check advertised names and count before invoking tools. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) [Node tests](https://nodejs.org/api/test.html)
- Lines 18–62. Preserve the numeric limit. [Provider reference](https://developer.squareup.com/reference/square/customers-api/list-customers) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- Lines 63–133. Preserve amount, currency and idempotency fields. [Provider reference](https://developer.squareup.com/reference/square/payments-api/create-payment) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- Lines 134–162. Surface a missing customer. [Provider reference](https://developer.squareup.com/reference/square/customers-api/delete-customer) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- Lines 163–235. Validate the single customer envelope. [Provider reference](https://developer.squareup.com/reference/square/customers-api/retrieve-customer) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)

### mcp-servers/twilio-mcp/evals/twilio-golden.json

- Lines 1–17. Check advertised names and count before invoking tools. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) [Node tests](https://nodejs.org/api/test.html)
- Lines 18–60. Form encode the friendly name. [Provider reference](https://www.twilio.com/docs/messaging/api/service-resource) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- Lines 61–123. Resolve the messaging service SID. [Provider reference](https://www.twilio.com/docs/messaging/api/service-resource) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- Lines 124–148. Use a well-formed synthetic SID for the missing service. [Provider reference](https://www.twilio.com/docs/api/errors/20404) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- Lines 149–225. Form encode both bundle IDs. [Provider reference](https://www.twilio.com/docs/messaging/api/brand-registration-resource) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)

### mcp-servers/resend-mcp/evals/resend-golden.json

- Lines 1–17. Check advertised names and count before invoking tools. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) [Node tests](https://nodejs.org/api/test.html)
- Lines 18–53. Match a UUID in the ID-only send response. [Provider reference](https://resend.com/docs/api-reference/emails/send-email) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- Lines 54–89. Distinguish provider validation errors. [Provider reference](https://resend.com/docs/api-reference/errors) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- Lines 90–158. Use the same UUID and require recipients. [Provider reference](https://resend.com/docs/api-reference/emails/retrieve-email) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- Lines 159–182. Keep the local legacy audiences fixture separate from the current segments endpoint. [Provider reference](https://resend.com/docs/api-reference/segments/list-segments) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)

### template/evals/mcp-evals/example.json

- Lines 1–17. Check advertised names and count before invoking tools. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) [Node tests](https://nodejs.org/api/test.html)
- Lines 18–49. Match a UUID in the ID-only send response. [Provider reference](https://resend.com/docs/api-reference/emails/send-email) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- Lines 50–81. Distinguish provider validation errors. [Provider reference](https://resend.com/docs/api-reference/errors) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- Lines 82–139. Use the same UUID and require recipients. [Provider reference](https://resend.com/docs/api-reference/emails/retrieve-email) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- Lines 140–163. Keep the local legacy audiences fixture separate from the current segments endpoint. [Provider reference](https://resend.com/docs/api-reference/segments/list-segments) [Tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)

### tests/recording-server.mjs

- Lines 1–17. Load only trusted generated handlers and inject schema registration. [Type stripping](https://nodejs.org/api/module.html) [VM limits](https://nodejs.org/api/vm.html)
- Lines 18–31. Record requests and return controlled JSON responses. [Response JSON](https://developer.mozilla.org/en-US/docs/Web/API/Response/json_static) [Assertions](https://nodejs.org/api/assert.html)

### tests/mcp-requests.test.mjs

- Lines 1–14. Reuse the handler adapter across request and golden tests. [Node modules](https://nodejs.org/api/module.html) [Test runner](https://nodejs.org/api/test.html)

### tests/mcp-golden.test.mjs

- Lines 1–43. Require response fidelity, error state and the selected scoring checks. [Partial assertions](https://nodejs.org/api/assert.html) [JSON Schema validation](https://json-schema.org/draft/2020-12/json-schema-validation) [MCP errors](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)
- Lines 44–68. Capture one HTTP request, including form or JSON serialization. [Response simulation](https://developer.mozilla.org/en-US/docs/Web/API/Response/json_static) [Service API](https://www.twilio.com/docs/messaging/api/service-resource)
- Lines 69–120. Check every provider and reject drift, missing evidence and false successes. [Subtests](https://nodejs.org/api/test.html) [Negative controls](https://nodejs.org/api/assert.html)

### rules/eval-mock-mode-discipline.md

- Lines 1–24. Separate offline handler checks from the local stdio process. [MCP transports](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) [npm scripts](https://docs.npmjs.com/cli/v11/using-npm/scripts/)
- Lines 25–37. Document required evidence for every scoring method. [Schema vocabulary](https://json-schema.org/draft/2020-12/json-schema-validation) [Tool results](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)
- Lines 38–42. Specify trust and replay limits. [VM boundaries](https://nodejs.org/api/vm.html)

### package.json

- Lines 55–57. Expose separate provider and gateway commands. [npm scripts](https://docs.npmjs.com/cli/v11/using-npm/scripts/) [Local stdio](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)
- Lines 61–61. Include deterministic tests in catalog validation. [Node tests](https://nodejs.org/api/test.html)
