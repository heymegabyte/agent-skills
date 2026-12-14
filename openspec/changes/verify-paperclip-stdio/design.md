# Stdio protocol boundary

- Keep one standalone transport for built-ins. Existing deployments copy the script individually.
- Apply [JSON-RPC errors](https://www.jsonrpc.org/specification) and [newline framing](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Support [legacy initialization](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) with a finite version list and [ping](https://modelcontextprotocol.io/specification/2025-11-25/basic/utilities/ping).
- Validate [per-request metadata](https://modelcontextprotocol.io/specification/2026-07-28/basic) independently.
- Use [discovery](https://modelcontextprotocol.io/specification/2026-07-28/schema) and [version errors](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle) for modern peers.
- Separate [tool failures](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) from protocol errors. Missing probes cannot certify health.
- Wait for [child close](https://nodejs.org/api/child_process.html) and process replies [line by line](https://nodejs.org/api/readline.html). Bound the wait and never retry a partial write.
- Keep the client on a known common legacy version for older host installations. Require three freshly written wiki documents.

## Input and delivery checks

- Walk the declared [object](https://json-schema.org/understanding-json-schema/reference/object),
  [array](https://json-schema.org/understanding-json-schema/reference/array),
  [numeric](https://json-schema.org/understanding-json-schema/reference/numeric) and
  [enum](https://json-schema.org/understanding-json-schema/reference/enum) constraints before calling a handler.
- The checker targets the catalog's keyword subset. A new schema keyword requires a matching regression test.
- Legacy standalone requests must now initialize first. Modern discovery and lists declare private, zero-duration caching.
- Compare [file observations](https://nodejs.org/api/fs.html) after shutdown and reconcile the rendered issue count.
- The wiki receipt covers the local files. Static reference notes cannot verify deployed architecture or provider state.
