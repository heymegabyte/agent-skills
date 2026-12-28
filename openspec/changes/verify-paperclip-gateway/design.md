# Paperclip gateway verification

Remote commands work without a local catalog. A failure must never replay a tool invocation.

## Review evidence

### bin/paperclip-mcp.ts

- Lines 1–42. Resolve checkout dependencies only for local commands. [nodejs.org](https://nodejs.org/api/module.html).
- Lines 43–93. Parse the endpoint before attaching credentials. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 94–116. Correlate the reply identifier and distinguish results from errors. [www.jsonrpc.org](https://www.jsonrpc.org/specification).
- Lines 117–143. Interpret event boundaries and multiline data. [html.spec.whatwg.org](https://html.spec.whatwg.org/multipage/server-sent-events.html).
- Lines 144–180. Negotiate JSON and event streams. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 181–211. Follow opaque cursors with a cycle guard. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/utilities/pagination).
- Lines 212–254. Check options before sending tool arguments. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 255–279. Collect successive pages for tool discovery. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/utilities/pagination).
- Lines 280–307. Preserve the requested name and propagate tool failures. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 308–369. Load local compiled modules from the chosen checkout. [nodejs.org](https://nodejs.org/api/module.html).
- Lines 370–423. Treat routing and search as catalog suggestions. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 424–486. Exercise catalog loads and failure diagnostics through subprocesses. [nodejs.org](https://nodejs.org/api/test.html).

### tests/paperclip-gateway.test.mjs

- Lines 1–77. Isolate network and checkout fixtures. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 78–94. Test standalone pagination. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/utilities/pagination).
- Lines 95–106. Separate stream notifications from replies. [html.spec.whatwg.org](https://html.spec.whatwg.org/multipage/server-sent-events.html).
- Lines 107–120. Verify a failed invocation occurs once. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 121–136. Reject invalid results and repeating pages. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/utilities/pagination).
- Lines 137–143. Check arguments before calls. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 144–161. Keep URL punctuation in filesystem paths. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 162–178. Check invalid flags through process exit status. [nodejs.org](https://nodejs.org/api/child_process.html).
