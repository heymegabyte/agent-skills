## Decision

Keep a reviewed provider list and discover data files within it. The registry and directory must agree before execution. Intercept every outbound request, check its serialization and inject the provider response. Preserve the original base golden cases.

The gateway and Project Sites have separate runners because their transport and setup differ. The eight base implementations remain available for clients and comparison tests. Their presence is an inventory advisory, not evidence that they are safe to delete.

## Section research

### package.json

- Lines 54–58. Run root provider tests, inventory checks and both native transports in series. Keep full isolated builds independently callable. [npm](https://docs.npmjs.com/cli/v11/using-npm/scripts), [ci](https://docs.npmjs.com/cli/v11/commands/npm-ci), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).

### rules/eval-mock-mode-discipline.md

- Lines 1–16. Retain routing metadata and triggers for local MCP evaluation requests. [yaml](https://yaml.org/spec/1.2.2/), [routing](https://agentskills.io/specification).
- Lines 17–29. Install the three lockfiles in their own directories. Distinguish provider, SDK and gateway runs. [ci](https://docs.npmjs.com/cli/v11/commands/npm-ci), [npm](https://docs.npmjs.com/cli/v11/using-npm/scripts), [stdio](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 30–34. Keep prompt selection evidence separate from handler execution. [routing](https://agentskills.io/specification), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 35–40. Require distinct IDs and match each suite to its declared server. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 41–46. Specify requests, scoring and error markers. Synthesize large boundary probes in memory. [schema](https://json-schema.org/understanding-json-schema/reference/object), [http](https://www.rfc-editor.org/rfc/rfc9110), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 47–52. Restrict sources to reviewed programs. No provider calls or live data in local fixtures. [vm](https://nodejs.org/api/vm.html), [fetch](https://fetch.spec.whatwg.org/), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).

### tests/mcp-golden.test.mjs

- Lines 1–9. Load trusted local JSON and the existing handler capture utility. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [types](https://nodejs.org/docs/latest-v24.x/api/typescript.html).
- Lines 10–25. Distinguish error flags, text content and provider codes from body equality. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [json](https://www.rfc-editor.org/rfc/rfc8259), [assert](https://nodejs.org/api/assert.html).
- Lines 26–45. Require the appropriate schema or partial shape. Compare lengths for expected arrays. [schema](https://json-schema.org/understanding-json-schema/reference/object), [assert](https://nodejs.org/api/assert.html).
- Lines 46–55. Assert the response status class and one intercepted request per ordinary call. [http](https://www.rfc-editor.org/rfc/rfc9110), [fetch](https://fetch.spec.whatwg.org/).
- Lines 56–69. Preserve form multiplicity checks and compare method, URL and body. [url](https://url.spec.whatwg.org/), [fetch](https://fetch.spec.whatwg.org/).
- Lines 70–89. Compare suite counts with the registry and reject repeated IDs, foreign owners and missing cases. [json](https://www.rfc-editor.org/rfc/rfc8259), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 90–107. Require no request on oversize input. Check the outbound request and the local error code for oversize output. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [assert](https://nodejs.org/api/assert.html).
- Lines 108–114. Restrict executable handlers to the reviewed set of provider pairs. [vm](https://nodejs.org/api/vm.html), [types](https://nodejs.org/docs/latest-v24.x/api/typescript.html).
- Lines 115–132. Read all ordinary JSON files in deterministic order and compare the actual tool count with the registry. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [order](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 133–154. Run each named case independently and check advertised names before invocation. [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 155–177. Verify the shared example and reject plausible but incorrect bodies and wrong requests. [assert](https://nodejs.org/api/assert.html), [schema](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 178–189. Exercise count drift, incomplete discovery, wrong ownership, repeated IDs and empty suites. [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 190–196. Detect an outbound request even if the result has the expected error flag. [assert](https://nodejs.org/api/assert.html), [fetch](https://fetch.spec.whatwg.org/).

### mcp-servers/_registry.json

- Lines 1–6. Retain the ordered tool inventory and generated source identifier. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [hash](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 7–18. Check bitwarden-hardened-mcp with 28 listed tools and three suite files. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [hash](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 19–30. Check bitwarden-mcp with 28 listed tools and three suite files. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [hash](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 31–42. Check github-hardened-mcp with 57 listed tools and three suite files. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [hash](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 43–54. Check github-mcp with 57 listed tools and three suite files. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [hash](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 55–66. Check openai-hardened-mcp with 12 listed tools and three suite files. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [hash](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 67–78. Check openai-mcp with 12 listed tools and three suite files. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [hash](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 79–90. Check posthog-hardened-mcp with 13 listed tools and three suite files. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [hash](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 91–102. Check posthog-mcp with 13 listed tools and three suite files. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [hash](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 103–114. Check projectsites-mcp with 34 listed tools and three suite files. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [hash](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 115–126. Check resend-hardened-mcp with 83 listed tools and three suite files. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [hash](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 127–138. Check resend-mcp with 83 listed tools and three suite files. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [hash](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 139–150. Check skills-gateway-mcp with 3 listed tools and three suite files. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [hash](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 151–162. Check square-hardened-mcp with 50 listed tools and three suite files. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [hash](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 163–174. Check square-mcp with 50 listed tools and three suite files. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [hash](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 175–186. Check stripe-hardened-mcp with 37 listed tools and three suite files. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [hash](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 187–198. Check stripe-mcp with 37 listed tools and three suite files. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [hash](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 199–210. Check twilio-hardened-mcp with 58 listed tools and three suite files. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [hash](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 211–224. Check twilio-mcp with 58 listed tools and three suite files. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [hash](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).

### mcp-servers/github-mcp/evals/reads.json

- Lines 1–3. Bind the suite to github-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–29. repos/get — Check repository identity and private status. [github](https://docs.github.com/en/rest/repos/repos#get-a-repository), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 30–56. repos/get-branch — Escape the slash and plus sign in a branch path segment. [branch](https://docs.github.com/en/rest/branches/branches#get-a-branch), [url](https://url.spec.whatwg.org/), [uri](https://www.rfc-editor.org/rfc/rfc3986).

### mcp-servers/github-mcp/evals/failures.json

- Lines 1–3. Bind the suite to github-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–27. repos/get — Reject an absent resource and preserve its provider-specific 404 body. [github](https://docs.github.com/en/rest/repos/repos#get-a-repository), [http](https://www.rfc-editor.org/rfc/rfc9110), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 28–53. repos/get-branch — Require a tool error and a distinct diagnostic on HTTP 429. [ghlimit](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api), [limit](https://www.rfc-editor.org/rfc/rfc6585), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/github-hardened-mcp/evals/reads.json

- Lines 1–3. Bind the suite to github-hardened-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–29. repos/get — Check repository identity and private status. [github](https://docs.github.com/en/rest/repos/repos#get-a-repository), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 30–56. repos/get-branch — Escape the slash and plus sign in a branch path segment. [branch](https://docs.github.com/en/rest/branches/branches#get-a-branch), [url](https://url.spec.whatwg.org/), [uri](https://www.rfc-editor.org/rfc/rfc3986).

### mcp-servers/github-hardened-mcp/evals/failures.json

- Lines 1–3. Bind the suite to github-hardened-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–27. repos/get — Reject an absent resource and preserve its provider-specific 404 body. [github](https://docs.github.com/en/rest/repos/repos#get-a-repository), [http](https://www.rfc-editor.org/rfc/rfc9110), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 28–53. repos/get-branch — Require a tool error and a distinct diagnostic on HTTP 429. [ghlimit](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api), [limit](https://www.rfc-editor.org/rfc/rfc6585), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/github-hardened-mcp/evals/limits.json

- Lines 1–3. Bind the suite to github-hardened-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–13. __meta_list_tools — Check both selected tools and the expected minimum listing. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [github](https://docs.github.com/en/rest/repos/repos#get-a-repository), [branch](https://docs.github.com/en/rest/branches/branches#get-a-branch).
- Lines 14–18. repos/get — Verify pre-request rejection of an oversized synthetic argument. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 19–33. repos/get — Verify one intercepted request followed by rejection of the oversized response. [fetch](https://fetch.spec.whatwg.org/), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [github](https://docs.github.com/en/rest/repos/repos#get-a-repository).

### mcp-servers/openai-mcp/evals/reads.json

- Lines 1–3. Bind the suite to openai-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–30. retrieveModel — Check a synthetic model identifier, owner and creation time. [model](https://platform.openai.com/docs/api-reference/models/retrieve), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 31–59. listFiles — Preserve file order, page size and an encoded cursor. [files](https://platform.openai.com/docs/api-reference/files/list), [url](https://url.spec.whatwg.org/), [uri](https://www.rfc-editor.org/rfc/rfc3986).

### mcp-servers/openai-mcp/evals/failures.json

- Lines 1–3. Bind the suite to openai-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–29. retrieveModel — Reject an absent resource and preserve its provider-specific 404 body. [model](https://platform.openai.com/docs/api-reference/models/retrieve), [http](https://www.rfc-editor.org/rfc/rfc9110), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 30–59. listFiles — Require a tool error and a distinct diagnostic on HTTP 429. [oilimit](https://platform.openai.com/docs/guides/error-codes), [limit](https://www.rfc-editor.org/rfc/rfc6585), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/openai-hardened-mcp/evals/reads.json

- Lines 1–3. Bind the suite to openai-hardened-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–30. retrieveModel — Check a synthetic model identifier, owner and creation time. [model](https://platform.openai.com/docs/api-reference/models/retrieve), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 31–59. listFiles — Preserve file order, page size and an encoded cursor. [files](https://platform.openai.com/docs/api-reference/files/list), [url](https://url.spec.whatwg.org/), [uri](https://www.rfc-editor.org/rfc/rfc3986).

### mcp-servers/openai-hardened-mcp/evals/failures.json

- Lines 1–3. Bind the suite to openai-hardened-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–29. retrieveModel — Reject an absent resource and preserve its provider-specific 404 body. [model](https://platform.openai.com/docs/api-reference/models/retrieve), [http](https://www.rfc-editor.org/rfc/rfc9110), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 30–59. listFiles — Require a tool error and a distinct diagnostic on HTTP 429. [oilimit](https://platform.openai.com/docs/guides/error-codes), [limit](https://www.rfc-editor.org/rfc/rfc6585), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/openai-hardened-mcp/evals/limits.json

- Lines 1–3. Bind the suite to openai-hardened-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–13. __meta_list_tools — Check both selected tools and the expected minimum listing. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [model](https://platform.openai.com/docs/api-reference/models/retrieve), [files](https://platform.openai.com/docs/api-reference/files/list).
- Lines 14–18. retrieveModel — Verify pre-request rejection of an oversized synthetic argument. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 19–32. retrieveModel — Verify one intercepted request followed by rejection of the oversized response. [fetch](https://fetch.spec.whatwg.org/), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [model](https://platform.openai.com/docs/api-reference/models/retrieve).

### mcp-servers/resend-mcp/evals/reads.json

- Lines 1–3. Bind the suite to resend-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–30. get-domains-domain-id — Retain the domain verification state and empty records. [domains](https://resend.com/docs/api-reference/domains/get-domain), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 31–55. get-domains — An empty domain page is successful and has no continuation. [domainlist](https://resend.com/docs/api-reference/domains/list-domains), [url](https://url.spec.whatwg.org/), [uri](https://www.rfc-editor.org/rfc/rfc3986).

### mcp-servers/resend-mcp/evals/failures.json

- Lines 1–3. Bind the suite to resend-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–28. get-domains-domain-id — Reject an absent resource and preserve its provider-specific 404 body. [domains](https://resend.com/docs/api-reference/domains/get-domain), [http](https://www.rfc-editor.org/rfc/rfc9110), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 29–53. get-domains — Require a tool error and a distinct diagnostic on HTTP 429. [reserr](https://resend.com/docs/api-reference/errors), [limit](https://www.rfc-editor.org/rfc/rfc6585), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/resend-hardened-mcp/evals/reads.json

- Lines 1–3. Bind the suite to resend-hardened-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–30. get-domains-domain-id — Retain the domain verification state and empty records. [domains](https://resend.com/docs/api-reference/domains/get-domain), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 31–55. get-domains — An empty domain page is successful and has no continuation. [domainlist](https://resend.com/docs/api-reference/domains/list-domains), [url](https://url.spec.whatwg.org/), [uri](https://www.rfc-editor.org/rfc/rfc3986).

### mcp-servers/resend-hardened-mcp/evals/failures.json

- Lines 1–3. Bind the suite to resend-hardened-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–28. get-domains-domain-id — Reject an absent resource and preserve its provider-specific 404 body. [domains](https://resend.com/docs/api-reference/domains/get-domain), [http](https://www.rfc-editor.org/rfc/rfc9110), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 29–53. get-domains — Require a tool error and a distinct diagnostic on HTTP 429. [reserr](https://resend.com/docs/api-reference/errors), [limit](https://www.rfc-editor.org/rfc/rfc6585), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/resend-hardened-mcp/evals/limits.json

- Lines 1–3. Bind the suite to resend-hardened-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–13. __meta_list_tools — Check both selected tools and the expected minimum listing. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [domains](https://resend.com/docs/api-reference/domains/get-domain), [domainlist](https://resend.com/docs/api-reference/domains/list-domains).
- Lines 14–18. get-domains-domain-id — Verify pre-request rejection of an oversized synthetic argument. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 19–32. get-domains-domain-id — Verify one intercepted request followed by rejection of the oversized response. [fetch](https://fetch.spec.whatwg.org/), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [domains](https://resend.com/docs/api-reference/domains/get-domain).

### mcp-servers/square-mcp/evals/reads.json

- Lines 1–3. Bind the suite to square-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–32. RetrieveLocation — Check nested location identity and status. [location](https://developer.squareup.com/reference/square/locations-api/retrieve-location), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 33–69. ListCustomers — Preserve the opaque customer cursor with reserved characters. [customers](https://developer.squareup.com/reference/square/customers-api/list-customers), [url](https://url.spec.whatwg.org/), [uri](https://www.rfc-editor.org/rfc/rfc3986).

### mcp-servers/square-mcp/evals/failures.json

- Lines 1–3. Bind the suite to square-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–31. RetrieveLocation — Reject an absent resource and preserve its provider-specific 404 body. [location](https://developer.squareup.com/reference/square/locations-api/retrieve-location), [http](https://www.rfc-editor.org/rfc/rfc9110), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 32–63. ListCustomers — Require a tool error and a distinct diagnostic on HTTP 429. [sqerr](https://developer.squareup.com/docs/build-basics/general-considerations/handling-errors), [limit](https://www.rfc-editor.org/rfc/rfc6585), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/square-hardened-mcp/evals/reads.json

- Lines 1–3. Bind the suite to square-hardened-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–32. RetrieveLocation — Check nested location identity and status. [location](https://developer.squareup.com/reference/square/locations-api/retrieve-location), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 33–69. ListCustomers — Preserve the opaque customer cursor with reserved characters. [customers](https://developer.squareup.com/reference/square/customers-api/list-customers), [url](https://url.spec.whatwg.org/), [uri](https://www.rfc-editor.org/rfc/rfc3986).

### mcp-servers/square-hardened-mcp/evals/failures.json

- Lines 1–3. Bind the suite to square-hardened-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–31. RetrieveLocation — Reject an absent resource and preserve its provider-specific 404 body. [location](https://developer.squareup.com/reference/square/locations-api/retrieve-location), [http](https://www.rfc-editor.org/rfc/rfc9110), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 32–63. ListCustomers — Require a tool error and a distinct diagnostic on HTTP 429. [sqerr](https://developer.squareup.com/docs/build-basics/general-considerations/handling-errors), [limit](https://www.rfc-editor.org/rfc/rfc6585), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/square-hardened-mcp/evals/limits.json

- Lines 1–3. Bind the suite to square-hardened-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–13. __meta_list_tools — Check both selected tools and the expected minimum listing. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [location](https://developer.squareup.com/reference/square/locations-api/retrieve-location), [customers](https://developer.squareup.com/reference/square/customers-api/list-customers).
- Lines 14–18. RetrieveLocation — Verify pre-request rejection of an oversized synthetic argument. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 19–32. RetrieveLocation — Verify one intercepted request followed by rejection of the oversized response. [fetch](https://fetch.spec.whatwg.org/), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [location](https://developer.squareup.com/reference/square/locations-api/retrieve-location).

### mcp-servers/twilio-mcp/evals/reads.json

- Lines 1–3. Bind the suite to twilio-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–28. FetchService — Use an artificial messaging service SID and compare returned fields. [service](https://www.twilio.com/docs/messaging/api/service-resource), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 29–63. ListService — Preserve case-sensitive page parameters and token encoding. [service](https://www.twilio.com/docs/messaging/api/service-resource), [url](https://url.spec.whatwg.org/), [uri](https://www.rfc-editor.org/rfc/rfc3986).

### mcp-servers/twilio-mcp/evals/failures.json

- Lines 1–3. Bind the suite to twilio-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–28. FetchService — Reject an absent resource and preserve its provider-specific 404 body. [twerr](https://www.twilio.com/docs/api/errors/20404), [http](https://www.rfc-editor.org/rfc/rfc9110), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 29–57. ListService — Require a tool error and a distinct diagnostic on HTTP 429. [twlimit](https://www.twilio.com/docs/api/errors/20429), [limit](https://www.rfc-editor.org/rfc/rfc6585), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/twilio-hardened-mcp/evals/reads.json

- Lines 1–3. Bind the suite to twilio-hardened-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–28. FetchService — Use an artificial messaging service SID and compare returned fields. [service](https://www.twilio.com/docs/messaging/api/service-resource), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 29–63. ListService — Preserve case-sensitive page parameters and token encoding. [service](https://www.twilio.com/docs/messaging/api/service-resource), [url](https://url.spec.whatwg.org/), [uri](https://www.rfc-editor.org/rfc/rfc3986).

### mcp-servers/twilio-hardened-mcp/evals/failures.json

- Lines 1–3. Bind the suite to twilio-hardened-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–28. FetchService — Reject an absent resource and preserve its provider-specific 404 body. [twerr](https://www.twilio.com/docs/api/errors/20404), [http](https://www.rfc-editor.org/rfc/rfc9110), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 29–57. ListService — Require a tool error and a distinct diagnostic on HTTP 429. [twlimit](https://www.twilio.com/docs/api/errors/20429), [limit](https://www.rfc-editor.org/rfc/rfc6585), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/twilio-hardened-mcp/evals/limits.json

- Lines 1–3. Bind the suite to twilio-hardened-mcp before evaluation. [json](https://www.rfc-editor.org/rfc/rfc8259), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 4–13. __meta_list_tools — Check both selected tools and the expected minimum listing. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [service](https://www.twilio.com/docs/messaging/api/service-resource), [service](https://www.twilio.com/docs/messaging/api/service-resource).
- Lines 14–18. FetchService — Verify pre-request rejection of an oversized synthetic argument. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 19–32. FetchService — Verify one intercepted request followed by rejection of the oversized response. [fetch](https://fetch.spec.whatwg.org/), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [service](https://www.twilio.com/docs/messaging/api/service-resource).
