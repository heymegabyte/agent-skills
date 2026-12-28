# Stripe MCP operator guide

Use `stripe-hardened-mcp` for new registrations. The [generated catalog](mcp-server/README.md) lists all 37 tools in server order. The [local policy](.mcp-prune-rules.json) selects names. It does not restrict who can call them.

The server can create payouts, issue refunds, confirm payments and delete customers. Require approval for writes and restrict the credentials and client permissions to the intended operations.

## Local call budget

- Set `MCP_STDIO_CALLS_PER_MINUTE` to an integer from 1 to 60000 before launch. Omit it to disable the limit. Invalid values stop startup.
- All tools share one rolling minute per process. Invalid attempts count. Listing tools and rejected excess calls consume no slots.
- Check `isError` for `LOCAL_RATE_LIMITED` and wait at least `retryAfterMs` before retrying. The server never replays a blocked call.
- Restarting resets the window. Coordinate account quotas across processes and follow upstream throttling separately.

## Build and register

From the repository root, use Node.js 24 and npm. This package has no checked-in lockfile. Review resolved versions before distributing a build.

```bash
cd mcp-servers/stripe-hardened-mcp/mcp-server
npm install --ignore-scripts
npm run build
```

Keep the entire `dist/` directory and runtime dependencies together. In a [stdio client](https://code.claude.com/docs/en/mcp), replace the example absolute path with the installed entry point. Use a trusted Node executable.

```json
{
  "mcpServers": {
    "stripe-hardened-mcp": {
      "command": "node",
      "args": ["/absolute/path/to/mcp-servers/stripe-hardened-mcp/mcp-server/dist/index.js"]
    }
  }
}
```

Have a trusted launcher inject `API_KEY` only into this server process. Use a [restricted sandbox key](https://docs.stripe.com/keys) with the necessary read permissions first. Keep keys out of configuration, prompts, command arguments and logs. The [handler](mcp-server/src/index.ts) uses the key as a bearer token. It does not pin a [Stripe API version](https://docs.stripe.com/api/versioning).

## Verify the connection

Initialize the client and compare `tools/list` with the catalog. Discovery is local and does not check Stripe permissions. With an authorized sandbox, use this read-only [tools/call](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) request.

```json
{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"GetBalance","arguments":{}}}
```

Check `result.isError` before parsing `result.content[0].text` as JSON. Confirm the [balance object](https://docs.stripe.com/api/balance/balance_retrieve) has `livemode: false`. Do not log the balance. A successful read does not establish write permissions.

## Request and failure handling

- Pass tool fields directly in `arguments`. The handler encodes Stripe parameters and rejects unknown top-level keys. Nested values can still require provider validation.
- The input limit is 65,536 serialized UTF-8 bytes. The success response limit is 1,048,576 bytes. Both report `SIZE_LIMIT_EXCEEDED`. Use [pagination](https://docs.stripe.com/api/pagination) on list tools where supported.
- `VALIDATION_ERROR` indicates invalid input. `HTTP_ERROR` includes a numeric status. The [response helper](mcp-server/src/mcp-error-response.ts) suppresses upstream error bodies, maps 204 and 205 to `{}` and reports malformed JSON as `INVALID_JSON`.
- A 30-second deadline covers fetch and body reads. Transport failures return `FETCH_ERROR`. A timeout, malformed result or oversized success response can follow a completed write.
- Reconcile uncertain writes against Stripe before retrying. This adapter sends no `Idempotency-Key`. For retryable POST workflows use an approved integration that supports [Stripe idempotency](https://docs.stripe.com/api/idempotent_requests).
- The [audit helper](mcp-server/src/audit-log.ts) and [scrubber](mcp-server/src/scrub-pii.ts) are outside dispatch. Audit writes require the [migration](mcp-server/migrations/0001_mcp_tool_calls.sql), an `AUDIT_DB` binding and explicit integration.

## Migration and maintenance

Switch one client registration at a time. Remove the previous registration only after verifying discovery and the approved sandbox read. Keep the [base source](../stripe-mcp/) in place for paired inventory checks and rollback.

After changing the [generator](../../bin/forge-skill-from-openapi.mjs) or the [Stripe OpenAPI input](https://github.com/stripe/openapi), compare generated files in a temporary directory. Review permissions, request encoding and schema changes before replacing anything. Run `npm run check:mcp-catalog` from the repository root and repeat sandbox verification before rollout.
