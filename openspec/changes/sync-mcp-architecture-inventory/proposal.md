## Why

After removing five Bitwarden operations, catalog generation and focused checks succeeded while the architecture map still advertised 28 operations per server. Only the full suite detected the mismatch.

## What Changes

- Render the map from the proposed registry during checkout catalog generation.
- Check map drift in read-only mode and retain isolated fixture behavior.
- Preserve unrelated map edits and refuse unsafe outputs before publishing the registry.

## Capabilities

### New Capabilities

- `sync-mcp-architecture-inventory` keeps the documented tool counts and generated registry together.

## Impact

The checkout catalog commands use the architecture renderer and its existing Python and YAML prerequisites. No server is started or contacted.
