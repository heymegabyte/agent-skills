## Why

Generated provider servers treat an unknown tool as an execution failure and repeat its untrusted name.
Their stdio startup handlers also print raw exception messages, which can expose configuration.

## What Changes

- Return a fixed invalid-parameters protocol error for unknown names in generated stdio and HTTP dispatch.
- Keep known tool failures in tool results. Keep startup diagnostics generic and off stdout.
- Align all eight checked-in provider pairs and the tracked Resend build.

## Capabilities

### New Capabilities

- `verify-mcp-entrypoints` checks protocol boundaries and redaction in generated provider servers.

## Impact

Clients calling stale names must handle a JSON-RPC error. Tool lists, permissions, credentials and provider requests stay unchanged.
