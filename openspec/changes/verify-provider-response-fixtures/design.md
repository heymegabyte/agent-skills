## Scope and evidence

- The five provider suites and the portable Resend example model synthetic inputs and responses. No test sends email, changes a repository, spends funds or registers a brand.
- Check selected object fields at each depth and require ordered arrays of the expected length. Keep additional provider fields outside the assertion.
- Match the runtime tool list to its registry digest and count. Golden discovery fields describe the checked-in surface. They make no availability claim about a live provider.
- Reject unsupported schema rules before evaluating fixture bodies. The tests use a limited vocabulary. The vector dimension, exact lookup IDs and nonempty lists describe these examples.
- Run `npm run test:mcp-golden` and `npm run check:mcp-catalog`. Mutations change both the upstream mock and the echoed result, so simple equality cannot make them pass.

## Section review

### tests/mcp-golden.test.mjs

- Lines 1–26. Compare selected fields recursively and check array order and lengths explicitly. [Node assertions](https://nodejs.org/api/assert.html#assertpartialdeepstrictequalactual-expected-message).
- Lines 27–56. Check the supported schema vocabulary even for absent properties. [Validation](https://json-schema.org/draft/2020-12/json-schema-validation) and [Core](https://json-schema.org/draft/2020-12/json-schema-core).
- Lines 57–101. Distinguish success content, HTTP status envelopes and the two PostHog compatibility responses. [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 102–125. Inspect each intercepted request before scoring the result. [Request](https://developer.mozilla.org/en-US/docs/Web/API/Request).
- Lines 126–170. Require complete inventories, distinct case names and request counts for size limits. [Node tests](https://nodejs.org/api/test.html).
- Lines 171–211. Match registered names and counts against the local registry before running cases. [MCP discovery](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 212–254. Compare the reusable example with the exercised fixture and check invalid suites. [Node assertions](https://nodejs.org/api/assert.html).
- Lines 255–301. Mutate realistic payloads and check rejection of nested extra values, invalid rules and reflected diagnostics. [JSON Schema](https://json-schema.org/draft/2020-12/json-schema-validation).

### mcp-servers/posthog-hardened-mcp/evals/errors.json

- Lines 1–30. Separate a private upstream message from the public missing-flag error. [PostHog](https://posthog.com/docs/api) and [MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 31–56. Verify the adapter's fixed throttling response independently of upstream diagnostics. [PostHog](https://posthog.com/docs/api).

### mcp-servers/github-mcp/evals/github-golden.json

- Lines 1–17. Check the registered names and the local minimum of 57 tools. [Reference](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 18–56. Read the synthetic account by login and check its identity. [Reference](https://docs.github.com/en/rest/users/users).
- Lines 57–99. Keep path keys out of the issue body and require the submitted text. [Reference](https://docs.github.com/en/rest/issues/issues).
- Lines 100–126. Model a forbidden repository deletion with an HTTP 403 result. [Reference](https://docs.github.com/en/rest/repos/repos).
- Lines 127–251. Constrain the open state filter and require full commit IDs for base and head. [Reference](https://docs.github.com/en/rest/pulls/pulls).

### mcp-servers/openai-mcp/evals/openai-golden.json

- Lines 1–17. Check the registered names and the local minimum of 12 tools. [Reference](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 18–89. Pass the completion token limit in the posted JSON and check the selected answer. [Reference](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create).
- Lines 90–163. Require a nonempty fixture list with typed model records. [Reference](https://platform.openai.com/docs/api-reference/models/list).
- Lines 164–277. Request exactly three dimensions and verify one vector, model, index and nonnegative usage. [Reference](https://developers.openai.com/api/reference/resources/embeddings/methods/create).
- Lines 278–308. Keep provider details out of the missing file error. [Reference](https://platform.openai.com/docs/api-reference/files/delete).

### mcp-servers/square-mcp/evals/square-golden.json

- Lines 1–17. Check the registered names and the local minimum of 50 tools. [Reference](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 18–61. Check the numeric page limit and omit the cursor on a final page. [Reference](https://developer.squareup.com/reference/square/customers-api/list-customers).
- Lines 62–133. Verify the amount, currency, location and idempotency data for a synthetic payment. [Reference](https://developer.squareup.com/reference/square/payments-api/create-payment).
- Lines 134–164. Report a missing customer through HTTP status. [Reference](https://developer.squareup.com/reference/square/customers-api/delete-customer).
- Lines 165–241. Match the requested customer ID and check the creation and update timestamps. [Reference](https://developer.squareup.com/reference/square/customers-api/retrieve-customer).

### mcp-servers/twilio-mcp/evals/twilio-golden.json

- Lines 1–17. Check the registered names and the local minimum of 58 tools. [Reference](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 18–61. Form encode the friendly name and use a documented content scanning mode. [Reference](https://www.twilio.com/docs/messaging/api/service-resource).
- Lines 62–127. Verify the requested service SID and accept hexadecimal letters in account SIDs. [Reference](https://www.twilio.com/docs/messaging/api/service-resource).
- Lines 128–154. Keep the provider error code inside the upstream fixture. [Reference](https://www.twilio.com/docs/api/errors/20404).
- Lines 155–263. Submit Mock as a form boolean and check both bundle IDs, SID formats and documented registration states. [Reference](https://www.twilio.com/docs/messaging/api/brand-registration-resource).

### mcp-servers/resend-mcp/evals/resend-golden.json

- Lines 1–18. Check the registered names and the local minimum of 83 tools. [Reference](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 19–54. Require the message contents and a returned ID matching the fixture pattern. [Reference](https://resend.com/docs/api-reference/emails/send-email).
- Lines 55–93. Isolate the missing sender using an otherwise populated request and a 422 mock. [Reference](https://resend.com/docs/api-reference/errors).
- Lines 94–166. Check that the returned email belongs to the requested ID and includes a recipient. [Reference](https://resend.com/docs/api-reference/emails/retrieve-email).
- Lines 167–190. Keep the deprecated audience route for older installations and check the final page flag. [Reference](https://resend.com/docs/api-reference/audiences/list-audiences).
- Lines 191–215. Exercise the replacement segments route with a final empty page. [Reference](https://resend.com/docs/api-reference/segments/list-segments).

### template/evals/mcp-evals/example.json

- Lines 1–18. Check the registered names and the local minimum of 83 tools. [Reference](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 19–50. Require the message contents and a returned ID matching the fixture pattern. [Reference](https://resend.com/docs/api-reference/emails/send-email).
- Lines 51–85. Isolate the missing sender using an otherwise populated request and a 422 mock. [Reference](https://resend.com/docs/api-reference/errors).
- Lines 86–147. Check that the returned email belongs to the requested ID and includes a recipient. [Reference](https://resend.com/docs/api-reference/emails/retrieve-email).
- Lines 148–171. Keep the deprecated audience route for older installations and check the final page flag. [Reference](https://resend.com/docs/api-reference/audiences/list-audiences).
- Lines 172–196. Exercise the replacement segments route with a final empty page. [Reference](https://resend.com/docs/api-reference/segments/list-segments).
