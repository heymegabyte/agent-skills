# GitHub MCP operator guide

Use `github-hardened-mcp` for new registrations. The [generated tool list](mcp-server/README.md#tools-57) covers 57 operations, including repository deletion, merges and workflow dispatch. The [allowlist](.mcp-prune-rules.json) governs which tools ship. GitHub permissions and client approvals govern what you can do.

## Local call budget

- Set `MCP_STDIO_CALLS_PER_MINUTE` to an integer from 1 to 60000 before launch. Omit it to disable the limit. Invalid values stop startup.
- All tools share one rolling minute per process. Invalid attempts count. Listing tools and rejected excess calls consume no slots.
- Check `isError` for `LOCAL_RATE_LIMITED` and wait at least `retryAfterMs` before retrying. The server never replays a blocked call.
- Restarting resets the window. Coordinate account quotas across processes and follow upstream throttling separately.

## Build and check locally

From the repository root, with the repository development dependencies installed, run the static validator and build the server.

```bash
node bin/validate-mcp-tools.mjs --server=github-hardened-mcp --ci
cd mcp-servers/github-hardened-mcp/mcp-server
npm install --ignore-scripts
npm run build
```

Keep the complete `dist/` directory and runtime dependencies together. Configure the client for [stdio](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports#stdio) with `node` as the command and the absolute path to `dist/index.js` as its only argument. Keep stdout reserved for protocol messages.

- Confirm `tools/list` matches the generated list. All 57 names include a slash, outside the [recommended MCP name characters](https://modelcontextprotocol.io/specification/2025-11-25/server/tools#tool-names). Check that your client can list and call these names before migrating.
- For [Claude Code](https://code.claude.com/docs/en/mcp), inspect the connection with `/mcp`. If replacing the base server, disable its registration before enabling this one. Restore the previous registration if the check fails. Keep both source trees for registry comparisons.

## Authorize a read

The [entry point](mcp-server/src/index.ts) sends the server process's `API_KEY` as a bearer token to `https://api.github.com`. Inject the token only into that process through your secret manager. Keep its value out of command arguments, checked-in files and logs.

Choose a [GitHub credential](https://docs.github.com/en/rest/authentication/authenticating-to-the-rest-api) with access to the intended owner and repository. For a fine-grained token, [Get a repository](https://docs.github.com/en/rest/repos/repos#get-a-repository) needs read access to repository metadata. Check permissions separately for each additional operation.

With approval, call `repos/get` using these arguments after substituting a repository you can read.

```json
{"owner":"example-org","repo":"example-repo"}
```

Check `isError` before parsing `content[0].text` as JSON. Confirm the returned `full_name` matches the intended repository. A successful listing alone proves neither token validity nor write access.

## Handle failures

The server returns [tool errors](https://modelcontextprotocol.io/specification/2025-11-25/server/tools#error-handling) with `isError: true`. Inspect the JSON code in the text result. The [response helper](mcp-server/src/mcp-error-response.ts) returns an empty object for HTTP 204 or 205.

| Code | Operator action |
| --- | --- |
| `VALIDATION_ERROR` | Check required fields and remove unknown top-level keys. The tool input schemas are strict. |
| `SIZE_LIMIT_EXCEEDED` | Keep serialized arguments within 65,536 UTF-8 bytes. Successful response bodies are limited to 1,048,576 bytes. Request less data where supported. |
| `HTTP_ERROR` | Inspect the numeric status. For a private repository, [check access as well as the path](https://docs.github.com/en/rest/using-the-rest-api/troubleshooting-the-rest-api) on 404. |
| `FETCH_ERROR` | Inspect transport availability. The 30-second timeout includes reading the response. Check whether a mutation took effect before retrying. |
| `INVALID_JSON` | Check the expected representation. A nonempty successful response must be valid UTF-8 JSON. |
| `SERIALIZATION_ERROR` | Inspect local result encoding without logging the payload. |

## Operational limits

- Pace requests in the caller and follow [GitHub retry guidance](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api).
- The stdio handler does not invoke the [audit helper](mcp-server/src/audit-log.ts) or [scrubber](mcp-server/src/scrub-pii.ts). Audit integration requires a dispatch wrapper, an `AUDIT_DB` binding and the [migration](mcp-server/migrations/0001_mcp_tool_calls.sql). Keep raw arguments and results out of telemetry.

## Maintain the catalog

Compare changes against [GitHub's OpenAPI descriptions](https://github.com/github/rest-api-description) and the local allowlist before updating the server. Review both variants together. From the repository root run `npm run generate:mcp-catalog` to refresh generated guides and inventory, inspect the diff, then run `npm run check:mcp-catalog`. Regeneration of the inventory does not rewrite handlers.
