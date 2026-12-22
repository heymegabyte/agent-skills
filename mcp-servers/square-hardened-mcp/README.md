# Square MCP operator guide

**This server targets production.** The [entry point](mcp-server/src/index.ts) sends requests to `https://connect.squareup.com`. A sandbox token cannot switch the host. Use offline tests during setup.

## Local call budget

- Set `MCP_STDIO_CALLS_PER_MINUTE` to an integer from 1 to 60000 before launch. Omit it to disable the limit. Invalid values stop startup.
- All tools share one rolling minute per process. Invalid attempts count. Listing tools and rejected excess calls consume no slots.
- Check `isError` for `LOCAL_RATE_LIMITED` and wait at least `retryAfterMs` before retrying. The server never replays a blocked call.
- Restarting resets the window. Coordinate account quotas across processes and follow upstream throttling separately.

## Build and register

Run from the repository root with Node.js 24 and npm in a disposable checkout. This nested package has no tracked lockfile. Review resolved versions before distribution.

```bash
cd mcp-servers/square-hardened-mcp/mcp-server
npm install --ignore-scripts
npm run build
```

Keep the complete `dist/` directory and runtime dependencies together. For [Claude Code](https://code.claude.com/docs/en/mcp), substitute the absolute path to the built entry point in this stdio configuration.

```json
{
  "mcpServers": {
    "square-hardened-mcp": {
      "command": "node",
      "args": ["/absolute/path/to/square-hardened-mcp/mcp-server/dist/index.js"]
    }
  }
}
```

Have an approved secret manager or launcher inject the seller's [access token](https://developer.squareup.com/docs/build-basics/access-tokens) as `API_KEY` only into the server process. The server sends it as a bearer token. Keep tokens out of registration files, command arguments and logs.

When migrating, disable the old registration and confirm the new tool list in the client. Retain both source variants for regression tests. Compare the [50 advertised operations](mcp-server/README.md#tools-50) with the [pruning policy](.mcp-prune-rules.json).

## Verify without contacting Square

Run these checks from the repository root with development dependencies installed. The request tests replace network access with a recording transport.

```bash
node bin/validate-mcp-tools.mjs --server=square-hardened-mcp --ci
node --test --test-name-pattern='square-hardened-mcp constructs' tests/mcp-requests.test.mjs
```

The following `tools/call` parameters describe an example read. A live call requires authorization to access the intended seller and environment. [ListLocations](https://developer.squareup.com/reference/square/locations-api/list-locations) uses `GET /v2/locations` and the `MERCHANT_PROFILE_READ` OAuth permission.

```json
{"name":"ListLocations","arguments":{}}
```

The server omits `Square-Version`. Check the application's [default API version](https://developer.squareup.com/docs/build-basics/versioning-overview) before interpreting results. For a live sandbox exercise use a separately configured [sandbox client](https://developer.squareup.com/docs/devtools/sandbox/overview).

## Handle results and writes

- Check `isError` before consuming the JSON in `content[0].text`. [Tool errors](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) differ from protocol failures.
- Strict top-level schemas reject unknown keys with `VALIDATION_ERROR`. Generic body records still need endpoint-specific checks. Serialized inputs over 65,536 UTF-8 bytes and responses over 1,048,576 bytes return `SIZE_LIMIT_EXCEEDED`.
- [Response handling](mcp-server/src/mcp-error-response.ts) reports `HTTP_ERROR` with status, `FETCH_ERROR` for transport failures and `INVALID_JSON` for malformed responses. Empty 204 and 205 responses yield `{}`.
- A 30-second timeout leaves the write outcome uncertain. Reconcile the transaction before retrying. For supported operations reuse the [idempotency key](https://developer.squareup.com/docs/build-basics/common-api-patterns/idempotency) for the same request.
- Require explicit authorization for payments, refunds and other mutations. The stdio entry point does not activate the optional audit log or PII scrubber. Keep sensitive arguments and results out of logs.
