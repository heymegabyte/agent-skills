# JSON tool outcomes

Use the [MCP tool error contract](https://modelcontextprotocol.io/specification/2026-07-28/server/tools).
Return `isError: true` for tool execution errors. Let the SDK handle protocol errors such as an unknown method.

## HTTP boundary

- Check the HTTP status before decoding. Preserve the status for non-2xx responses, including an HTML error page.
- For JSON endpoints, return an empty object for 204 and 205. Keep valid JSON scalars such as false, zero and null.
- Treat empty 200 responses, malformed JSON and invalid UTF-8 as errors. Use a dedicated handler for binary, text or streaming operations.
- Apply the timeout through the response read. The default JSON payload limit is 1,048,576 bytes before parsing.
- Do not forward raw exceptions or upstream diagnostics. Keep caller-provided validation messages and error codes free of private data.

## Use the shipped helper

The [template helper](../template/utils/mcp-error-response.ts) ships beside generated handlers. Both transports share it.

```ts
import { mcpFetch } from './mcp-error-response.js';

export function readSummary(url: URL) {
  return mcpFetch(() => fetch(url, { signal: AbortSignal.timeout(30_000) }));
}
```

Validate the decoded shape separately for application use. The byte limit covers the upstream JSON, excluding later serialization.
An accepted HTTP response alone cannot prove completion of a background job.

## Verification

Exercise valid and invalid bodies, split multibyte characters, oversized responses and failed requests using local fixtures.
The 2026-06-18 incident exposed handlers that treated upstream failures as success. Check the result flag and error category in addition to content.

### Check installed JavaScript

Run from the source checkout. Set the installed root to the checkout used by your launcher.

```sh
node bin/check-mcp-builds.mjs --offline --verify-stdio \
  --verify-installed github-hardened-mcp --installed-root "$HOME/.agentskills"
```

- Select one generated server by its exact registry name. Omit the root to check the current checkout. Offline builds require a populated npm cache.
- The checker compares every generated file with a clean build using the shared lockfile. Only the fresh build runs the stdio probe.
- GitHub search receives a simulated HTTP 401. The probe requires a sanitized error and checks that the private response body stays out of the result.
- On drift, stage a fresh build separately and verify it first. Back up ignored outputs before replacing them. Review tracked changes separately.
- Recheck after installation. Matching JavaScript leaves runtime dependencies, credentials and already running processes unverified.
- Confirm access with an authorized read-only operation in a fresh process. Keep credentials and response bodies out of reports.
