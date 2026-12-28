## Decisions

- Run the compiled server factory through the SDK in-memory transport. The linked client covers initialization, discovery and dispatch for all 34 local tool names.
- Compare ordered requests, error markers and declared fields. A reserved API origin, a temporary executable and isolated files keep these checks offline.
- Validate CLI plans separately from provisioning failures. Server failure details retain the provider's original status.
- These fixtures check local contracts. They do not establish live provider behavior, cloud availability or timing under load.

## Section research

### mcp-servers/projectsites-mcp/mcp-server/src/tools.ts

- Lines 1–45. Separate the manifest, transport and resource handlers across three categories. [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [bridge](https://github.com/StefanTerdell/zod-to-json-schema), [d1](https://developers.cloudflare.com/workers/wrangler/commands/d1/).
- Lines 46–69. Preserve schema inference from the declared parser to each handler. [ts](https://www.typescriptlang.org/docs/handbook/2/generics.html), [zod](https://v3.zod.dev/).
- Lines 70–81. Normalize object properties and required lists for discovery under the installed Zod 3 bridge. [schema](https://json-schema.org/understanding-json-schema/reference/object), [bridge](https://github.com/StefanTerdell/zod-to-json-schema), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 82–97. Validate IDs and bounded pagination while retaining offset zero. [zod](https://v3.zod.dev/), [url](https://url.spec.whatwg.org/).
- Lines 98–110. Distinguish mandatory business name, optional slug and nullable contacts. [zod](https://v3.zod.dev/), [post](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/POST).
- Lines 111–123. Keep optional profile edits separate from the record identifier. [patch](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/PATCH), [zod](https://v3.zod.dev/).
- Lines 124–135. Require explicit confirmation for deletion and a named ZIP path for deployment. [form](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects), [zod](https://v3.zod.dev/).
- Lines 136–146. Identify site status and health independently of log page options and analytics filters. [url](https://url.spec.whatwg.org/), [zod](https://v3.zod.dev/).
- Lines 147–155. Keep the hostname and its primary designation distinct from the site ID. [schema](https://json-schema.org/understanding-json-schema/reference/object), [zod](https://v3.zod.dev/).
- Lines 156–173. Accept zero for a single check and limit the configured poll duration. No wall-clock bound is claimed for remote calls. [timer](https://nodejs.org/docs/latest-v24.x/api/timers.html), [zod](https://v3.zod.dev/).
- Lines 174–193. Resolve SDK paths before deciding whether to send query or body fields. [http](https://www.rfc-editor.org/rfc/rfc9110), [url](https://url.spec.whatwg.org/).
- Lines 194–207. Preserve media kinds, pagination and object-valued profile data. [schema](https://json-schema.org/understanding-json-schema/reference/object), [zod](https://v3.zod.dev/).
- Lines 208–216. Keep SLA percentages within the inclusive range and accept incident objects. [zod](https://v3.zod.dev/), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 217–235. List sites, encode an individual ID and send creation data only on the collection POST. [post](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/POST), [uri](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent).
- Lines 236–239. Remove the path ID before serializing changed fields. [patch](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/PATCH), [uri](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent).
- Lines 240–257. Use an identical encoded path in previews and confirmed deletes. The preview stays local. [uri](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent), [http](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 258–277. Use multipart file parts and keep the optional chat separate from the distribution path. [form](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 278–291. Send log pagination only in the query. The site ID belongs in the path once. [url](https://url.spec.whatwg.org/), [uri](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent).
- Lines 292–301. Keep both optional analytics dates while removing the site identifier from the query. [url](https://url.spec.whatwg.org/), [http](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 302–309. Verify hostnames are site-scoped and the primary designation defaults to false. [post](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/POST), [uri](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent).
- Lines 310–322. Check the four organization surfaces through their distinct read routes. [http](https://www.rfc-editor.org/rfc/rfc9110), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 323–337. Use the site ID from either supported creation response shape before reading workflow status. [post](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/POST), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 338–355. The zero-wait fixture exercises a single status check and preserves pending state. [timer](https://nodejs.org/docs/latest-v24.x/api/timers.html), [http](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 356–367. Forward filters for snapshots, media and submissions without reusing path fields. [url](https://url.spec.whatwg.org/), [uri](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent).
- Lines 368–374. Send the unwrapped profile object to the scoped trust route. [put](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/PUT), [uri](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent).
- Lines 375–382. Keep administrative reads, SSO replacement and SLA submission separate. [put](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/PUT), [post](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/POST).
- Lines 383–401. Test D1 and KV creation plans alongside list operations. [d1](https://developers.cloudflare.com/workers/wrangler/commands/d1/), [kv](https://developers.cloudflare.com/workers/wrangler/commands/kv/).
- Lines 402–429. Check R2 resource names, binding plans and refusal for missing local values. [r2](https://developers.cloudflare.com/workers/wrangler/commands/r2/), [binding](https://developers.cloudflare.com/workers/wrangler/configuration/), [worker](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 430–443. Compare discoverable tool names against the executed case set to expose missing dispatch. [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [ts](https://www.typescriptlang.org/docs/handbook/2/generics.html).
- Lines 444–458. Check manifest payload shape and the local definition of a pending launch. [schema](https://json-schema.org/understanding-json-schema/reference/object), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [timer](https://nodejs.org/docs/latest-v24.x/api/timers.html).

### mcp-servers/projectsites-mcp/mcp-server/src/provisioning.ts

- Lines 1–24. Treat mutation as a plan until confirmation and keep command arguments separate. [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [binding](https://developers.cloudflare.com/workers/wrangler/configuration/), [worker](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 25–37. Record output, diagnostics and exit status distinctly. The display limit counts characters. [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [buffer](https://nodejs.org/docs/latest-v24.x/api/buffer.html).
- Lines 38–55. Pass an argument vector directly and keep the child timeout local. [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [timer](https://nodejs.org/docs/latest-v24.x/api/timers.html).
- Lines 56–75. Wait for channel closure before shaping success or failure. [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [stream](https://nodejs.org/docs/latest-v24.x/api/stream.html).
- Lines 76–95. Parse JSON when possible while allowing a banner before the payload. [json](https://www.rfc-editor.org/rfc/rfc8259), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 96–114. Preserve the nonzero exit status for the MCP error envelope and structured data on success. [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 115–125. Check exact proposed argv and distinguish plans from applied changes. [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 126–140. Keep D1 resource names constrained and confirmation disabled by default. [d1](https://developers.cloudflare.com/workers/wrangler/commands/d1/), [zod](https://v3.zod.dev/).
- Lines 141–152. Exercise namespace title and bucket name through their respective schemas. [kv](https://developers.cloudflare.com/workers/wrangler/commands/kv/), [r2](https://developers.cloudflare.com/workers/wrangler/commands/r2/), [zod](https://v3.zod.dev/).
- Lines 153–164. Keep binding type, name, target and confirmation distinct. [binding](https://developers.cloudflare.com/workers/wrangler/configuration/), [toml](https://toml.io/en/v1.0.0), [zod](https://v3.zod.dev/).
- Lines 165–184. Only exercise the missing-value path through the SDK. Source environment is deliberately empty. [worker](https://developers.cloudflare.com/workers/configuration/secrets/), [zod](https://v3.zod.dev/).
- Lines 185–200. Compare D1 create plans and fake list arguments including JSON output. [d1](https://developers.cloudflare.com/workers/wrangler/commands/d1/), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 201–214. Verify KV namespace commands and the list variant without invoking a cloud service. [kv](https://developers.cloudflare.com/workers/wrangler/commands/kv/), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 215–228. Distinguish bucket creation from listing. [r2](https://developers.cloudflare.com/workers/wrangler/commands/r2/), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 229–245. Render one family-specific array of tables with the appropriate target key. [binding](https://developers.cloudflare.com/workers/wrangler/configuration/), [toml](https://toml.io/en/v1.0.0).
- Lines 246–270. Check file existence and existing bindings before any write. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [binding](https://developers.cloudflare.com/workers/wrangler/configuration/).
- Lines 271–291. Validate the exact R2 preview snippet and unchanged temporary config. [toml](https://toml.io/en/v1.0.0), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 292–307. A missing value must return a visible tool error and stop before invoking a child. [worker](https://developers.cloudflare.com/workers/configuration/secrets/), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 308–324. Review the separation of plans, stdin and reported results using only synthetic data. [worker](https://developers.cloudflare.com/workers/configuration/secrets/), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).

### mcp-servers/projectsites-mcp/mcp-server/src/index.ts

- Lines 1–29. The server exposes discovery and dispatch while keeping protocol output separate from diagnostics. [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [trans](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 30–39. Verify the server name through the client handshake. [lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle), [memory](https://github.com/modelcontextprotocol/typescript-sdk/blob/v1.x/src/inMemory.ts).
- Lines 40–53. Encode a single text block and mark error results explicitly. [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 54–69. Register the real handler pair with injected transport dependencies. [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [memory](https://github.com/modelcontextprotocol/typescript-sdk/blob/v1.x/src/inMemory.ts).
- Lines 70–74. Validate each call before invoking its handler. [zod](https://v3.zod.dev/), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 75–90. Promote failed provisioning envelopes into tool errors with original detail. Preserve reviewable deletion previews. [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [status](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok).
- Lines 91–109. The package test imports the server factory without starting stdio. [trans](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), [process](https://nodejs.org/docs/latest-v24.x/api/process.html).

### mcp-servers/projectsites-mcp/mcp-server/src/http.ts

- Lines 1–28. Inject the fetch implementation and keep runtime environment data isolated. [fetch](https://fetch.spec.whatwg.org/), [env](https://nodejs.org/docs/latest-v24.x/api/environment_variables.html).
- Lines 29–44. Preserve the upstream status and typed failure message. [status](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok), [http](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 45–69. Build queries using URL parameters and distinguish form uploads from ordinary JSON. [url](https://url.spec.whatwg.org/), [form](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects).
- Lines 70–97. Configure only a test key for the intercepted HTTP boundary. [http](https://www.rfc-editor.org/rfc/rfc9110), [fetch](https://fetch.spec.whatwg.org/).
- Lines 98–110. Allow fetch to supply the multipart boundary and inspect the actual uploaded bytes. [form](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects), [time](https://developer.mozilla.org/en-US/docs/Web/API/AbortController/abort).
- Lines 111–127. Observe the request signal and map fetch failures to the adapter contract. [time](https://developer.mozilla.org/en-US/docs/Web/API/AbortController/abort), [fetch](https://fetch.spec.whatwg.org/).
- Lines 128–147. Surface the upstream failure even when the body is valid JSON. [json](https://www.rfc-editor.org/rfc/rfc8259), [status](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok).
- Lines 148–156. Retain the text fallback limit independently of structured fixture replies. [json](https://www.rfc-editor.org/rfc/rfc8259), [http](https://www.rfc-editor.org/rfc/rfc9110).

### mcp-servers/projectsites-mcp/mcp-server/src/config.ts

- Lines 1–23. The local endpoint map defines the expected SDK routes. No live endpoint compatibility claim is made. [http](https://www.rfc-editor.org/rfc/rfc9110), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 24–44. Resolve fixture configuration at call time using a reserved domain and local executable. [env](https://nodejs.org/docs/latest-v24.x/api/environment_variables.html), [ietf](https://www.rfc-editor.org/rfc/rfc2606).
- Lines 45–65. Exercise all nine SDK route templates independently of the implementation table. [url](https://url.spec.whatwg.org/), [http](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 66–77. Exclude operator overrides from deterministic evaluation runs. [env](https://nodejs.org/docs/latest-v24.x/api/environment_variables.html), [http](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 78–85. Encode path segments before query serialization. [uri](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent), [url](https://url.spec.whatwg.org/).

### mcp-servers/projectsites-mcp/mcp-server/test/evals.test.ts

- Lines 1–11. Import the compiled server implementation and real MCP client. [tstest](https://nodejs.org/docs/latest-v24.x/api/test.html), [memory](https://github.com/modelcontextprotocol/typescript-sdk/blob/v1.x/src/inMemory.ts), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 12–18. Validate intercepted request definitions and reject unexpected fixture fields. [zod](https://v3.zod.dev/), [http](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 19–31. Require distinct case identities, result flags and nonempty expected payloads. [zod](https://v3.zod.dev/), [schema](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 32–43. Compare arrays exactly and verify every required object field recursively. [assert](https://nodejs.org/docs/latest-v24.x/api/assert.html), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 44–50. Load the three tracked suites from the compiled test location and reject duplicate IDs. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [tstest](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 51–66. Create linked transports and isolate temporary environment state. Remove files after the suite. [memory](https://github.com/modelcontextprotocol/typescript-sdk/blob/v1.x/src/inMemory.ts), [env](https://nodejs.org/docs/latest-v24.x/api/environment_variables.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 67–74. Use a throwaway executable to simulate a nonzero status or echo list arguments. [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 75–91. Inspect each Request in order and return the declared status and reply without network access. [fetch](https://fetch.spec.whatwg.org/), [form](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects).
- Lines 92–98. Compare tool discovery against unique case coverage after initialization. [lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 99–109. Redirect every file-based input to the temporary directory before dispatch. [tstest](https://nodejs.org/docs/latest-v24.x/api/test.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 110–121. Compare the request trace, error marker, payload and config contents after each call. [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [assert](https://nodejs.org/docs/latest-v24.x/api/assert.html).

### mcp-servers/projectsites-mcp/evals/core.json

- Lines 1–27. Preserve zero-offset pagination on the collection. [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [url](https://url.spec.whatwg.org/).
- Lines 28–48. Fetch one site with encoded slash and space. [uri](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent), [http](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 49–72. Compare creation fields to the intercepted request body. [post](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/POST), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 73–97. Send status as a patch without the path ID in the body. [patch](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/PATCH), [uri](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent).
- Lines 98–113. Preview the encoded deletion target without an HTTP call. [uri](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 114–135. Confirm deletion against the exact preview route. [http](https://www.rfc-editor.org/rfc/rfc9110), [uri](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent).
- Lines 136–160. Compare the ZIP filename and default distribution folder. [form](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 161–181. Read the workflow state without modifying it. [http](https://www.rfc-editor.org/rfc/rfc9110), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 182–205. Propagate the disabled health feature as a structured 404. [status](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 206–228. Verify logs contain the site ID only in the path. [url](https://url.spec.whatwg.org/), [uri](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent).
- Lines 229–251. Pass the inclusive range as query fields. [url](https://url.spec.whatwg.org/), [http](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 252–272. Scope hostname reads to the requested site. [http](https://www.rfc-editor.org/rfc/rfc9110), [uri](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent).
- Lines 273–298. Assert the default primary flag in the request. [post](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/POST), [zod](https://v3.zod.dev/).
- Lines 299–317. Read a simulated account identity. [http](https://www.rfc-editor.org/rfc/rfc9110), [ietf](https://www.rfc-editor.org/rfc/rfc2606).
- Lines 318–336. Observe the organization trust route independently. [http](https://www.rfc-editor.org/rfc/rfc9110), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 337–355. Exercise simulated enterprise information. [http](https://www.rfc-editor.org/rfc/rfc9110), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 356–374. Read integration status without payment activity. [http](https://www.rfc-editor.org/rfc/rfc9110), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 375–412. Follow creation with exactly one workflow read for a zero-wait launch. [post](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/POST), [timer](https://nodejs.org/docs/latest-v24.x/api/timers.html).
- Lines 413–427. Reject invalid slugs before any request. [zod](https://v3.zod.dev/), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/projectsites-mcp/evals/sdk.json

- Lines 1–25. Page a site-specific snapshot list. [url](https://url.spec.whatwg.org/), [uri](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent).
- Lines 26–46. Forward the media kind filter. [url](https://url.spec.whatwg.org/), [zod](https://v3.zod.dev/).
- Lines 47–68. Escape an ampersand in a form status filter. [url](https://url.spec.whatwg.org/), [uri](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent).
- Lines 69–89. Read the encoded site trust route. [http](https://www.rfc-editor.org/rfc/rfc9110), [uri](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent).
- Lines 90–116. Send the profile object without its wrapper. [put](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/PUT), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 117–137. Preserve the audit export offset. [url](https://url.spec.whatwg.org/), [http](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 138–156. Return the simulated disabled SSO state. [http](https://www.rfc-editor.org/rfc/rfc9110), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 157–182. Keep a false setting when serializing a configuration update. [put](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/PUT), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 183–210. Accept the inclusive SLA ceiling. [post](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/POST), [zod](https://v3.zod.dev/).
- Lines 211–226. Reject percentages exceeding 100 before dispatch. [zod](https://v3.zod.dev/), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/projectsites-mcp/evals/provisioning.json

- Lines 1–18. Inspect D1 creation arguments without applying the plan. [d1](https://developers.cloudflare.com/workers/wrangler/commands/d1/), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 19–33. Verify KV namespace title placement. [kv](https://developers.cloudflare.com/workers/wrangler/commands/kv/), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 34–48. Verify R2 bucket creation remains a preview. [r2](https://developers.cloudflare.com/workers/wrangler/commands/r2/), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 49–59. Parse the fake D1 listing command response. [d1](https://developers.cloudflare.com/workers/wrangler/commands/d1/), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 60–70. Check the exact namespace list argument sequence. [kv](https://developers.cloudflare.com/workers/wrangler/commands/kv/), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 71–81. Check the bucket list subcommand. [r2](https://developers.cloudflare.com/workers/wrangler/commands/r2/), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 82–98. Compare the R2 binding preview with the intended array entry. [binding](https://developers.cloudflare.com/workers/wrangler/configuration/), [toml](https://toml.io/en/v1.0.0).
- Lines 99–112. Refuse an absent value using an empty runtime environment. [worker](https://developers.cloudflare.com/workers/configuration/secrets/), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 113–128. Preserve a fake CLI failure status as error detail. [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 129–142. Reject malformed resource names before planning. [zod](https://v3.zod.dev/), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
