# Graph transport evidence

- Four offline tests reproduced the original request, dispatch and receipt issues. A fifth covers graph fallback handling.
- Preserve direct calls for the existing one-shot graph client. Full session lifecycle enforcement remains outside this adapter.
- The local graph command uses text or structured object output. The adapter accepts exactly representable safe integer IDs or strings.
- A local fixture exercises stdio and the Unix socket. The optional live index canary requires its separately verified binary.

## Section research

### bin/context-graph-mcp.ts

- Lines 1–9. Use Node streams for the stdio transport and retain the local socket bridge. [trans](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 10–26. Require absolute endpoint paths and six nonempty host binding values. [path](https://nodejs.org/docs/latest-v24.x/api/path.html).
- Lines 27–29. Resolve the query module from its own file URL, independent of the caller directory. [url](https://nodejs.org/docs/latest-v24.x/api/url.html).
- Lines 30–41. Advertise one read-only tool and name each supported graph operation explicitly. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 42–53. Require an object for arguments and one to 128 nonempty path strings. [schema](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 54–67. Exclude arrays from named parameters and reject absolute paths, NULs and parent segments before dispatch. [path](https://nodejs.org/docs/latest-v24.x/api/path.html).
- Lines 68–75. Require successful child status and an object for structured data. Supply text when the graph process provides structured output alone. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 76–87. Validate the local graph adapter's text blocks before assigning evidence. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 88–99. Consume one record per line. A parse failure leaves the next line available. [readline](https://nodejs.org/docs/latest-v24.x/api/readline.html).
- Lines 100–113. Reject null, fractional and unsafe numeric IDs. Preserve string IDs and ignore notifications. [basic](https://modelcontextprotocol.io/specification/2025-11-25/basic).
- Lines 114–118. Report invalid named parameters with the original request ID. [rpc](https://www.jsonrpc.org/specification).
- Lines 119–136. Require a version string, echo supported versions and offer the newest supported alternative otherwise. [life](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle).
- Lines 137–140. Respond to pings with an empty result and keep tool discovery available. [ping](https://modelcontextprotocol.io/specification/2025-11-25/basic/utilities/ping).
- Lines 141–154. Distinguish an unknown tool from an unknown method and reject extra graph fields. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 155–171. Check the operation, paths and argument object against the advertised schema before invoking the child. [schema](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 172–176. Measure serialized UTF-8 bytes for the 16 KiB query limit. [buffer](https://nodejs.org/docs/latest-v24.x/api/buffer.html).
- Lines 177–186. Pass the command and its arguments separately and preserve timeout and output limits. [child process](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 187–195. Write a private receipt with exclusive creation after validation. Retain only the first successful binding. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 196–213. Recognize the existing exit code 75 contract and require a known banner and route. [child process](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 214–225. Return a tool failure without raw child diagnostics on unrecognized execution errors. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 226–234. Separate unknown methods and internal failures from JSON syntax errors. [rpc](https://www.jsonrpc.org/specification).
- Lines 235–242. Serve standard input directly or allow one host socket client to finish reading replies after input EOF. [net](https://nodejs.org/docs/latest-v24.x/api/net.html).
- Lines 243–254. Preserve the aggregate socket byte budget and explicitly close the connection on timeout or error. [net](https://nodejs.org/docs/latest-v24.x/api/net.html).
- Lines 255–259. Announce readiness over IPC after binding the endpoint. [child process](https://nodejs.org/docs/latest-v24.x/api/child_process.html).

### tests/graph-stdio.test.mjs

- Lines 1–17. Use built-in process, socket and filesystem fixtures with the Node test runner. [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 18–25. Build CRLF-framed requests with the real adapter path and fixed synthetic bindings. [trans](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 26–38. Bound subprocess lifetimes and decode each response independently. [child process](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 39–59. Exercise invalid IDs, numeric and string zero, parse recovery and silent notifications. [basic](https://modelcontextprotocol.io/specification/2025-11-25/basic).
- Lines 60–74. Test version fallback alongside method and parameter error codes. [life](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle).
- Lines 75–88. Isolate the adapter and its graph dependencies in a temporary directory. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 89–105. Substitute a recording graph child so tests can observe dispatch and fallback behavior offline. [child process](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 106–126. Cover the multibyte limit and malformed inputs and verify the child never started. [buffer](https://nodejs.org/docs/latest-v24.x/api/buffer.html).
- Lines 127–140. Wait for process readiness before connecting and clean up the fixture. [child process](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 141–149. Read framed socket responses and check that incomplete success produces no receipt. [readline](https://nodejs.org/docs/latest-v24.x/api/readline.html).
- Lines 150–164. Compare the structured result, synthesized text and unchanged host binding across repeated successful calls. [assert](https://nodejs.org/docs/latest-v24.x/api/assert.html).
- Lines 165–178. Feed known and malformed fallback output and an invalid text block into the adapter. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 179–186. Verify the documented route and the generic failure path separately. [assert](https://nodejs.org/docs/latest-v24.x/api/assert.html).
