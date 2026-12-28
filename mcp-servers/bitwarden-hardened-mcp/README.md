# Bitwarden MCP operator guide

Use `bitwarden-hardened-mcp` for approved organization administration. Retain the base package for paired regression tests. Disable any duplicate client registration.

## Local call budget

- Set `MCP_STDIO_CALLS_PER_MINUTE` to an integer from 1 to 60000 before launch. Omit it to disable the limit. Invalid values stop startup.
- All tools share one rolling minute per process. Invalid attempts count. Listing tools and rejected excess calls consume no slots.
- Check `isError` for `LOCAL_RATE_LIMITED` and wait at least `retryAfterMs` before retrying. The server never replays a blocked call.
- Restarting resets the window. Coordinate account quotas across processes and follow upstream throttling separately.

## Check the API boundary

The [local catalog](mcp-server/README.md#tools-23) advertises 23 names. The [Bitwarden Public API](https://bitwarden.com/help/public-api/) covers collections, members, groups, events and policies. Check each operation against the provider contract before enabling it.

**Rebuild and restart each installed variant, then refresh client discovery.** Remove cached references to `list_items`, `get_item`, `edit_item`, `delete_item` and `create_item`. Both packages reject those names before sending a request. Individual items belong to the separate [Vault Management API](https://bitwarden.com/help/bitwarden-apis/).

The server targets `https://api.bitwarden.com/public`. For [EU or self-hosted organizations](https://bitwarden.com/help/server-geographies/), leave this build disconnected. It has no instance selector.

## Verify offline

With the repository development dependencies installed, run these checks from the repository root. They inspect source and use a recording transport without connecting to a vault.

```bash
node bin/validate-mcp-tools.mjs --server=bitwarden-hardened-mcp --ci
node --test --test-name-pattern='^bitwarden-hardened-mcp constructs' tests/mcp-requests.test.mjs
```

For example, this synthetic tool request should construct a GET to `/public/collections` with no body. Do not send the result of a real collection query to logs or shared transcripts.

```json
{"name":"list_org_collections","arguments":{}}
```

## Build and restrict access

Use Node.js 24 in a disposable checkout. The nested package has no tracked lockfile. Review resolved dependencies before distributing the build.

```bash
cd mcp-servers/bitwarden-hardened-mcp/mcp-server
npm install --ignore-scripts
npm run build
```

Keep the complete `dist/` directory and runtime dependencies. Configure [stdio](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) with `node` and the absolute path to `dist/index.js`.

- Enforce an allowlist in the calling client or gateway. Start with only the approved read and require explicit review for any write. Keep the adapter disconnected if the client cannot enforce that boundary.
- The process reads `API_KEY` as a bearer **access token**. A trusted broker must supply the short-lived token for the approved organization through the child environment. The [organization API key](https://bitwarden.com/help/public-api/) grants broad access. Keep its client secret out of this process.
- The adapter neither obtains nor refreshes tokens. Keep secrets out of commands, registration files, prompts and reports. For HTTP 401, check organization, region and expiry before relaunching with a fresh token.

## Handle responses

Check [`isError`](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) before interpreting the JSON in `content[0].text`. Successful data can still be sensitive.

- The 23 strict schemas reject unknown top-level keys. Free-form body fields still require review. Invalid arguments return `VALIDATION_ERROR`.
- Arguments over 65,536 serialized UTF-8 bytes or response bodies over 1,048,576 bytes return `SIZE_LIMIT_EXCEEDED`.
- HTTP failures return `HTTP_ERROR` with a numeric status. Transport failures, including the 30-second timeout, return `FETCH_ERROR`. Reconcile uncertain writes before retrying.
- The [response helper](mcp-server/src/mcp-error-response.ts) returns `{}` for 204 and 205. Malformed JSON returns `INVALID_JSON`.

## Optional controls

The stdio handler does not activate [audit logging](mcp-server/src/audit-log.ts) or [argument masking](mcp-server/src/scrub-pii.ts).

For a separate audit integration, review the [migration](mcp-server/migrations/0001_mcp_tool_calls.sql), bind `AUDIT_DB` in the intended runtime and wrap validated calls with `withAuditLog`. Test success and failure records using synthetic arguments and opaque actor IDs. Writes are best effort. Never record raw requests, responses or tokens.
