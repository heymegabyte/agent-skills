## Why

- The graph adapter accepts invalid request IDs and sends undeclared tool fields to the query path without checking the advertised schema.
- Unknown tool names incorrectly report an unknown JSON-RPC method. A malformed successful child result can also produce a success receipt.

## What Changes

- Classify requests, notifications and parse failures separately and validate the graph call shape before spawning a query.
- Validate successful child output before recording a bound receipt. Exercise stdio and a local socket with offline fixtures.

## Impact

- Preserve the six host arguments, the named graph tool, existing graph fallback notices and direct checkpoint queries.
- Rely on the graph CLI for worktree checks, graph coverage and per-query semantics.
