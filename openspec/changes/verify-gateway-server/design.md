# Gateway protocol and lifecycle checks

The gateway uses the installed v1 SDK with three synchronous local tools. Clients need accurate discovery, predictable failures and an executable that also starts through a package link.

## Section research

### mcp-servers/skills-gateway-mcp/mcp-server/src/index.ts

- Lines 1–29. Distinguish successful misses from protocol errors and failed tool executions. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [rpc](https://www.jsonrpc.org/specification).
- Lines 30–68. Use SDK 1.29.0 stdio, decoded file paths, and existing schema exports. [sdk](https://github.com/modelcontextprotocol/typescript-sdk/blob/v1.x/src/server/stdio.ts), [path](https://nodejs.org/api/url.html), [transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 69–88. Compare cached entries with the fresh build even when the stored digest matches. Retain the original build timestamp on a cache hit. [fs](https://nodejs.org/api/fs.html), [util](https://nodejs.org/api/util.html).
- Lines 89–138. Refresh the live name map once per snapshot. Avoid mixing an old root with newly resolved names. [fs](https://nodejs.org/api/fs.html), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 139–161. Expose three definitions through the negotiated tools capability, with no unsolicited stdout. [lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 162–175. Validate searches before reading the current index. An empty result remains a successful answer. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [zod](https://v3.zod.dev/).
- Lines 176–217. Resolve exact paths from one snapshot, remove absolute filesystem diagnostics and keep requested section handling. [fs](https://nodejs.org/api/fs.html), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [markdown](https://spec.commonmark.org/0.31.2/#atx-headings).
- Lines 218–246. Return a tool error when a matching rule disappears. Reserve invalid parameters for unknown tool names. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [rpc](https://www.jsonrpc.org/specification).
- Lines 247–261. Retain heading comparison and avoid repeating the same nested heading span. [markdown](https://spec.commonmark.org/0.31.2/#atx-headings).
- Lines 262–282. Preserve the digest-bound continuation contract and avoid slicing a surrogate pair. [crypto](https://nodejs.org/api/crypto.html), [unicode](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String).
- Lines 283–291. Apply the UTF-16 reply limit to successful and failed calls alike. [unicode](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 292–319. Keep readiness and watcher diagnostics on stderr and retain optional cache and watcher controls. [transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), [fs](https://nodejs.org/api/fs.html).
- Lines 320–344. Install signal handlers before reporting readiness. The installed SDK listens for data and errors, so handle EOF explicitly after buffered messages. [sdk](https://github.com/modelcontextprotocol/typescript-sdk/blob/v1.x/src/server/stdio.ts), [streams](https://nodejs.org/api/stream.html), [lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle).
- Lines 345–358. Allow stderr to flush and resolve package links before comparing the JavaScript entry path. [node](https://nodejs.org/api/process.html), [esm](https://nodejs.org/api/esm.html), [fs](https://nodejs.org/api/fs.html), [path](https://nodejs.org/api/url.html).

### mcp-servers/skills-gateway-mcp/mcp-server/src/tools.ts

- Lines 1–17. Express nonblank text in both Zod and JSON Schema. Keep shared section and cursor limits. [zod](https://v3.zod.dev/), [schema](https://json-schema.org/understanding-json-schema/reference/string).
- Lines 18–35. Validate the search text, optional kind, result count and extra properties. [zod](https://v3.zod.dev/), [objects](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 36–47. Enforce nonblank names and section labels while preserving the existing empty-list behavior. [arrays](https://json-schema.org/understanding-json-schema/reference/array), [schema](https://json-schema.org/understanding-json-schema/reference/string).
- Lines 48–67. Keep rule lookups strictly typed and preserve the public SDK interface. [zod](https://v3.zod.dev/), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 68–83. Advertise the validated keyword constraints in search discovery. [objects](https://json-schema.org/understanding-json-schema/reference/object), [schema](https://json-schema.org/understanding-json-schema/reference/string).
- Lines 84–98. Expose the section array limit and cursor length to clients before invocation. [arrays](https://json-schema.org/understanding-json-schema/reference/array), [schema](https://json-schema.org/understanding-json-schema/reference/string).
- Lines 99–115. Keep rule discovery aligned with the handler and retain all four entry kinds. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [objects](https://json-schema.org/understanding-json-schema/reference/object).

### mcp-servers/skills-gateway-mcp/mcp-server/src/server.test.ts

- Lines 1–32. Use isolated temporary files, SDK in-memory transports and per-test cleanup. [test](https://nodejs.org/api/test.html), [fs](https://nodejs.org/api/fs.html), [sdk](https://github.com/modelcontextprotocol/typescript-sdk/blob/v1.x/src/server/stdio.ts).
- Lines 33–52. Read actual list results, check bounds and exercise blank and excessive arguments. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [arrays](https://json-schema.org/understanding-json-schema/reference/array), [schema](https://json-schema.org/understanding-json-schema/reference/string).
- Lines 53–60. Check protocol error codes separately from known execution errors and successful search misses. [rpc](https://www.jsonrpc.org/specification), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 61–71. Swap catalogs at the source boundary to expose multiple reads during a single call. [test](https://nodejs.org/api/test.html), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 72–86. Simulate damaged cache entries with unchanged metadata and confirm on-disk repair. [fs](https://nodejs.org/api/fs.html), [util](https://nodejs.org/api/util.html).
- Lines 87–97. Round trip Unicode through UTF-8 to detect broken surrogate boundaries. [unicode](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String).
- Lines 98–114. Launch a linked executable, send initialization over stdin and verify clean protocol output and exit on EOF. [child](https://nodejs.org/api/child_process.html), [transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), [lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle).
- Lines 115–123. Remove a matching rule after indexing and require an explicit tool error. [fs](https://nodejs.org/api/fs.html), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 124–139. Send SIGTERM to the direct Node executable after readiness. Windows lacks equivalent POSIX signal handling. [node](https://nodejs.org/api/process.html), [child](https://nodejs.org/api/child_process.html), [lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle).

## External boundary

Tests use local in-memory and stdio transports. Manual SIGINT and SIGTERM checks target the resolved Node binary on macOS. A launcher such as Volta can report its own signal status. Hosted clients and Windows process behavior remain unverified.
