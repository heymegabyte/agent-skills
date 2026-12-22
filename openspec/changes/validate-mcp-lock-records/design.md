## Build evidence

The repository uses npm lockfile version 3 and unaliased registry archives. Match the scoped or unscoped package and version against that layout. A direct optional dependency still needs a record when the install omits it on this platform. A canonical integrity field confirms its encoding. npm checks the actual archive bytes during installation.

Run `node bin/check-mcp-builds.mjs --check-only` for structure and `node bin/check-mcp-builds.mjs --offline` with a populated cache for compilation. Both cover 18 manifests across three graphs. The [npm lockfile documentation](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/) explains registry substitution. The recorded URL alone cannot establish the effective network destination.

The build and test line ranges below refer to `a2ad45f7`. See [build input verification](../verify-mcp-build-inputs/design.md) for the subsequent lock and output checks.

### bin/check-mcp-builds.mjs

- Lines 1–13. Use the checked-in registry and package roots. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 14–24. Compare declared dependencies including optional entries. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 25–34. Require an exact archive reference because URL origin excludes user information and path. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 35–42. Reject noncanonical padding bits with a decode and encode comparison. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc4648.html).
- Lines 43–51. Compare shared dependency graphs after accounting for the package name. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/).
- Lines 52–75. Pair each generated server with its reference lock or require its own. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/).
- Lines 76–85. Compare both distribution listings and the compiled bytes. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 86–108. Install in a disposable directory with lifecycle scripts disabled. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-ci/).
- Lines 109–121. Clean up build work even after a compiler failure. [nodejs.org](https://nodejs.org/api/fs.html).

### tests/mcp-builds.test.mjs

- Lines 1–26. Exercise lock metadata and missing direct records. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 27–37. Check package identity separately from shared graph equality. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 38–54. Mutate and remove each tracked module independently. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 55–74. Test altered names, invalid integrity text, unexpected links and private URLs. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 75–81. An optional root dependency must still appear in the graph. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 82–94. Reject additional output in either directory. [nodejs.org](https://nodejs.org/api/test.html).

## Legacy result review

The original ranges below refer to `8dc94240`. Later generator, Twilio and fixture changes shifted or replaced parts of that revision. Keep the historical record intact. Use the current tests for live source locations.

### openspec/changes/protect-legacy-provider-results/design.md

- Lines 1–11. The 338 active tools describe synthetic legacy handler coverage. The 1,684 disabled branches were inspected without invocation. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 12–17. Parse arguments before dispatch on both transports. [zod.dev](https://zod.dev/basics).
- Lines 18–21. The build now checks both output lists in addition to module bytes. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-ci/).
- Lines 22–25. Treat registry supersession as guidance independent of server readiness. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 26–29. Compare graph drift and generated output drift independently. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 30–33. The HTTP status matrix uses a subset of tools per variant. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch).
- Lines 34–39. Separate request comparisons from stdio execution. The hardened PostHog adapter uses distinct error handling. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 40–43. Use invalid arguments as a pre-dispatch negative control. [zod.dev](https://zod.dev/basics).
- Lines 44–51. Compare both tracked Resend modules with a clean build. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-ci/).
- Lines 52–70. Bitwarden keeps 28 active tools. Missing-group fixtures verify bounded errors. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 71–89. GitHub keeps 57 active tools and 1,134 disabled guards. Only the active handlers execute. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 90–93. The revised GitHub deletion fixture exercises a forbidden response with HTTP 403. [docs.github.com](https://docs.github.com/en/rest/using-the-rest-api/troubleshooting-the-rest-api).
- Lines 94–116. OpenAI exercises 12 active handlers and fixed failure envelopes. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 117–139. Compare 83 compiled Resend requests with source-level method, URL and body observations. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch).
- Lines 140–143. Template examples describe a response contract independent of live provider access. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 144–166. Square covers 50 active handlers and separate failure examples. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 167–185. Stripe retains 550 disabled guards alongside 37 active handlers. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 186–208. The 58 Twilio handlers require separate authentication checks after the credential migration. [www.twilio.com](https://www.twilio.com/docs/usage/requests-to-twilio).
- Lines 209–226. Check 13 legacy PostHog handlers independently of the hardened adapter. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
