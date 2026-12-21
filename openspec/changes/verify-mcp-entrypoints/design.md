## Decision

- Follow the [MCP tools error model](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) for unknown names.
- Throw the SDK invalid-parameters error before any provider call. Preserve the normal result for a known tool with invalid arguments.
- Keep descriptive provider context in the process identity. Use a fixed startup diagnostic and a nonzero exit.
- Patch only the generated boundary and imports in the curated snapshots. Full regeneration would replace independently pruned operations.
- Reuse the hardened PostHog listing for admission before checking configuration. Preserve its existing error handling for known tools.

## Verification

- Check every provider pair and fresh outputs from the forge with synthetic requests.
- Simulate failed transport connections with a private marker. Verify unsuccessful exit and a fixed stderr message.
- Compile with pinned dependencies. Exercise real JSON-RPC requests offline with no credentials or provider calls.
- Rebuild tracked Resend JavaScript and compare all output bytes.

## Reproduce

- Run `node bin/check-mcp-builds.mjs --offline --verify-stdio` with the lockfile dependencies in the npm cache.
- Run `node tests/verify-forged-worker.mjs` for authenticated HTTP dispatch against the offline fixture.
- The stdio probe clears inherited environment values and stops on a fetch attempt. Use it only for trusted checked-in servers.
