# Preserve OpenAPI operations across generated outputs

## Why

Local Path Item references silently lose all their operations and extensions can create bogus routes. Colliding fallback tool names make a second operation unreachable. These are high-priority generation errors because the CLI reports success in each case.

## What Changes

- Resolve local Path Items and server variable defaults before writing output. Reject unsupported versions and ambiguous options.
- Keep the client, commands and MCP catalog consistent on supported routes, placeholders and operation identities.
- Report the scope of optional MCP scaffolding accurately.

## Impact

The existing generator and offline fixtures use Node, TypeScript and the repository's recording server. No regeneration of published provider snapshots or external deployment occurs.
