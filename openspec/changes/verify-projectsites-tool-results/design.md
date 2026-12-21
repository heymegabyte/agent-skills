# Verify ProjectSites operations

## Decisions and evidence

- The original offline run stalled after HTTP headers. Terminating that worker exposed six further failures in client isolation, launch recovery, binding comparison and output handling.
- One owner changed transport, workflow and provisioning together because each supplies results to the same MCP handler. Confidence is high (0.92) for the exercised offline cases.
- The transport bounds response bytes and keeps the timer active through stream consumption. An injected fetch must honor abort signals while awaiting headers.
- The launch tool never retries the creation request. After obtaining an ID it reports uncertain or failed workflow state with a read action.
- The binding editor parses TOML twice and compares the source before replacement. It assumes a single writer and handles top-level D1, KV and R2 entries.
- A trusted local Wrangler and constrained environment remain necessary. The server has access to the files and environment of the account running it.
- A clean installation of the lockfile, NodeNext type checking and 95 offline tests passed on Node 24.24.0. Tests include linked MCP clients and direct stdio startup.
- No live provisioning or publication occurred. The citations document relevant contracts. They do not validate deployed route availability or every transitive dependency.

## Section review

### mcp-servers/projectsites-mcp/mcp-server/src/config.ts

- Lines 1–18. Separate the local endpoint defaults from claims about live route availability. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 19–30. Use positive integer millisecond budgets within Node timer limits. [nodejs.org](https://nodejs.org/api/timers.html).
- Lines 31–37. Resolve Wrangler settings from the provided environment. [developers.cloudflare.com](https://developers.cloudflare.com/workers/wrangler/system-environment-variables/).
- Lines 38–70. Associate route overrides with the client that supplied them. [url.spec.whatwg.org](https://url.spec.whatwg.org/).
- Lines 71–83. Encode identifiers separately and reject unused or missing placeholders. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent).

### mcp-servers/projectsites-mcp/mcp-server/src/http.ts

- Lines 1–29. Keep fetch injectable and define runtime ownership. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch).
- Lines 30–60. Distinguish status failures from local request errors. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 61–78. Reject origin changes and dot segments before URL normalization. [url.spec.whatwg.org](https://url.spec.whatwg.org/).
- Lines 79–109. Bind bearer authorization to a single destination and reject overrides. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc6750).
- Lines 110–130. Reject redirects and keep the abort signal attached after headers. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Request/redirect).
- Lines 131–158. Treat invalid declared JSON and explicit failure flags as errors. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 159–187. Cancel stalled or oversized readers and release their locks. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/cancel).

### mcp-servers/projectsites-mcp/mcp-server/src/index.ts

- Lines 1–42. Align the handshake name and version with the installed package. [nodejs.org](https://nodejs.org/api/packages.html).
- Lines 43–60. Separate tool results from structured failures. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 61–92. Preserve recovery metadata and withhold raw exception text. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 93–112. Compare the real executable with the module URL before starting stdio. [nodejs.org](https://nodejs.org/api/esm.html).

### mcp-servers/projectsites-mcp/mcp-server/src/tools.ts

- Lines 1–61. Keep typed handlers behind a common registry. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/generics.html).
- Lines 62–82. Generate schema properties for MCP discovery. [github.com](https://github.com/StefanTerdell/zod-to-json-schema).
- Lines 83–140. Validate identifiers before constructing site paths. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent).
- Lines 141–175. Constrain analytics, hostnames and polling arguments. [zod.dev](https://zod.dev/api).
- Lines 176–219. Select SDK routes per runtime and validate tool arguments. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 220–258. Preserve separate create, update and confirmed deletion semantics. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 259–279. Leave multipart boundary generation to fetch. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/FormData/append).
- Lines 280–324. Encode identifiers in workflow, domain and read requests. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent).
- Lines 325–344. Treat an ambiguous creation identity as a reason to reconcile before retry. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 345–373. Use a monotonic polling budget and return a read action for pending work. [nodejs.org](https://nodejs.org/api/perf_hooks.html).
- Lines 374–400. Keep SDK body and query maps explicit. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 401–444. Expose provisioning through dedicated schemas and handlers. [developers.cloudflare.com](https://developers.cloudflare.com/workers/wrangler/commands/).
- Lines 445–474. Normalize known workflow state fields without coercing arbitrary data. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).

### mcp-servers/projectsites-mcp/mcp-server/src/provisioning.ts

- Lines 1–40. Keep argument arrays and separate process streams. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 41–89. Bound retained output and handle stream failures and timeouts. [nodejs.org](https://nodejs.org/api/stream.html).
- Lines 90–102. Translate supported aliases and omit the Project Sites API key. [developers.cloudflare.com](https://developers.cloudflare.com/workers/wrangler/system-environment-variables/).
- Lines 103–151. Shape CLI results separately from plans and suppress secret streams. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 152–180. Validate resource and confirmation inputs before invoking Wrangler. [developers.cloudflare.com](https://developers.cloudflare.com/d1/wrangler-commands/).
- Lines 181–215. Accept a named environment source for secret values. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 216–228. Keep D1 listing independent from confirmed creation. [developers.cloudflare.com](https://developers.cloudflare.com/d1/wrangler-commands/).
- Lines 229–242. Plan KV creation and list namespaces through the runtime binary. [developers.cloudflare.com](https://developers.cloudflare.com/kv/reference/kv-commands/).
- Lines 243–256. Use bucket commands for R2 provisioning. [developers.cloudflare.com](https://developers.cloudflare.com/r2/reference/wrangler-commands/).
- Lines 257–275. Quote binding fields separately to preserve TOML structure. [toml.io](https://toml.io/en/v1.0.0).
- Lines 276–312. Parse current and proposed TOML and compare resource identity. [github.com](https://github.com/squirrelchat/smol-toml).
- Lines 313–328. Recheck file identity and content before replacing from a sibling path. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 329–355. Send the value over stdin and discard both command streams. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).

### mcp-servers/projectsites-mcp/mcp-server/test/http.test.ts

- Lines 1–28. Check query omission and origin normalization. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 29–68. Exercise missing authentication, headers and nested error messages. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc6750).
- Lines 69–107. Test abort handling and transport failure classification. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/AbortController/abort).
- Lines 108–124. Check isolated credentials and redirect policy. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Request/redirect).
- Lines 125–136. Require reader cancellation under a separate test deadline. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/cancel).
- Lines 137–157. Exercise malformed JSON, failure envelopes, byte caps and unsafe destinations. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259).

### mcp-servers/projectsites-mcp/mcp-server/test/provisioning.test.ts

- Lines 1–66. Create and remove a per-test binary in a temporary directory. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 67–82. Check argument boundaries and nonzero exit codes. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 83–115. Check plans and confirmed commands without real accounts. [developers.cloudflare.com](https://developers.cloudflare.com/workers/wrangler/commands/).
- Lines 116–153. Check missing sources and secret output suppression. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 154–212. Check rendered blocks, dry runs and unchanged conflicts. [developers.cloudflare.com](https://developers.cloudflare.com/workers/wrangler/configuration/).
- Lines 213–240. Exercise single quotes, malformed TOML and repeated application. [toml.io](https://toml.io/en/v1.0.0).
- Lines 241–252. Keep symlinks untouched and injected table syntax in strings. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 253–264. Verify Cloudflare variables and secret isolation inside a fake executable. [developers.cloudflare.com](https://developers.cloudflare.com/workers/wrangler/system-environment-variables/).

### mcp-servers/projectsites-mcp/mcp-server/test/tools.test.ts

- Lines 1–62. Record requests under test configuration. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch).
- Lines 63–141. Check registry completeness, schemas and tool identities. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 142–211. Check site request methods, body shapes and launch order. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 212–249. Check SDK path interpolation and endpoint overrides. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent).
- Lines 250–265. Reject invalid tool arguments before dispatch. [zod.dev](https://zod.dev/api).
- Lines 266–295. Verify uncertain identities, short polling windows and missing placeholders. [nodejs.org](https://nodejs.org/api/assert.html).

### mcp-servers/projectsites-mcp/mcp-server/test/evals.test.ts

- Lines 1–49. Validate fixture exchanges and expected result shapes. [zod.dev](https://zod.dev/api).
- Lines 50–98. Link a client and server with an isolated runtime. [raw.githubusercontent.com](https://raw.githubusercontent.com/modelcontextprotocol/typescript-sdk/v1.x/src/inMemory.ts).
- Lines 99–122. Compare observed exchanges and MCP error indicators. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 123–165. Verify no duplicate creation, read recovery and exception privacy through the SDK. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/projectsites-mcp/mcp-server/test/server-info.test.ts

- Lines 1–39. Compare handshake identity with the package manifest. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 40–55. Test direct symlink execution and unrelated index imports with clean stdout. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).

### mcp-servers/projectsites-mcp/mcp-server/README.md

- Lines 1–10. Introduce the available tool groups. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 11–42. Show the compiled stdio entry point and environment placeholders. [code.claude.com](https://code.claude.com/docs/en/mcp).
- Lines 43–63. Explain authentication scope, response limits and redirect handling. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc6750).
- Lines 64–87. Separate API reads from mutating tools. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 88–104. Document placeholders for SDK route overrides. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent).
- Lines 105–117. Identify read and confirmation gates for Wrangler commands. [developers.cloudflare.com](https://developers.cloudflare.com/workers/wrangler/commands/).
- Lines 118–142. Describe dry runs and the single-writer config boundary. [developers.cloudflare.com](https://developers.cloudflare.com/workers/wrangler/configuration/).
- Lines 143–149. Recover pending and failed workflows by reading status. [developers.cloudflare.com](https://developers.cloudflare.com/workflows/build/workers-api/).
- Lines 150–163. Keep provisioning confirmation explicit in the launch example. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 164–173. Explain what offline verification establishes. [nodejs.org](https://nodejs.org/api/test.html).

### mcp-servers/projectsites-mcp/mcp-server/package.json

- Lines 1–18. Keep executable and package files aligned with compiled ESM output. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 19–35. Declare the TOML parser as a runtime dependency compatible with Node 20. [github.com](https://github.com/squirrelchat/smol-toml).

### mcp-servers/projectsites-mcp/mcp-server/package-lock.json

- Lines 1–27. Match root dependency declarations and executable metadata. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json).
- Lines 28–1139. Reinstall the unchanged locked dependencies with scripts disabled. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-ci).
- Lines 1140–1151. Pin the parser release and integrity with a portable npm URL. [github.com](https://github.com/squirrelchat/smol-toml).
- Lines 1152–1280. Keep the remaining resolved entries unchanged and verify lock consumption. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json).

### mcp-servers/projectsites-mcp/mcp-server/tsconfig.json

- Lines 1–7. Model Node ESM resolution during type checking. [www.typescriptlang.org](https://www.typescriptlang.org/tsconfig/moduleResolution.html).
- Lines 8–18. Preserve strict indexed access and suppress emission after compile errors. [www.typescriptlang.org](https://www.typescriptlang.org/tsconfig/noEmitOnError.html).

### mcp-servers/projectsites-mcp/mcp-server/.gitignore

- Lines 1–5. Keep generated JavaScript, local environment settings and logs outside version control. [git-scm.com](https://git-scm.com/docs/gitignore).
