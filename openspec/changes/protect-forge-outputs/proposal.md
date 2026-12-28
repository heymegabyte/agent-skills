## Why

The generator recommends editing commands, then replaces them on rerun. A late schema error or missing template can leave output behind. Linked destinations can redirect writes.

## What Changes

- Render skill and MCP files in memory. Inspect every destination before creating files.
- Preserve byte-identical output and unrelated files. Require explicit replacement of changed regular files.
- Reject symlink destinations, repeated flags and input collisions. Make unsupported methods visible.
- Filter sensitive keys before audit serialization and isolate logging failures from tool results.

## Impact

Rebuilding a changed target requires a fresh directory or explicit replacement. Offline tests cover both transports. No remote API or deployment is needed.
