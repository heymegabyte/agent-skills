# Audit helper parity

## Finding

The checked-in wrappers hashed unfiltered arguments before their failure guard. A serialization error could hide a successful result or replace a thrown exception. The generated version also treated resolved MCP errors as successes.

## Decision

- Keep the generated helpers standalone. The package ships the source templates so generation works away from a checkout.
- Preserve the original result or exception. The 2500 ms deadline limits the asynchronous wait. It cannot cancel a D1 operation already in flight or interrupt synchronous work.
- Treat a digest as restricted metadata. Apply authorization, input size limits and a field allowlist before dispatch. Pattern-based masking is incomplete.
- Verify applications separately. Generating a wrapper creates no database, binding, server registration or delivery guarantee.

## Verification

- Run `node --test tests/mcp-audit.test.mjs tests/openapi-forge.test.mjs tests/mcp-requests.test.mjs`.
- The fixtures compile the generated TypeScript, simulate a stalled sink, test SQLite constraints through prepared statements and compare checked-in files to fresh output.
- Compile a fresh HTTP and stdio scaffold from an isolated npm install. No live tool dispatch or customer data is needed.

## Section review

The source ranges below refer to `022e1e1b`. Use the named files and tests to locate the current implementation. The ownership hook checks workspace behavior separately from invocation logging.

### forge-templates/mcp-audit-log.ts.tpl

- Lines 1–19. Declare fixed metadata fields and the minimum D1 binding interface. [developers.cloudflare.com](https://developers.cloudflare.com/d1/worker-api/prepared-statements/).
- Lines 20–25. Digest only the screened JSON representation. [developers.cloudflare.com](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/).
- Lines 26–35. Map error details to controlled labels and bind explicit columns. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 36–48. Stop awaiting the sink after the local deadline and clear the timer without claiming cancellation. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/race).
- Lines 49–57. Recognize a returned MCP tool error without reading result content. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 58–74. Preserve thrown values without reading user-controlled error names. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/name).
- Lines 75–84. Keep the original resolved object while reporting its protocol outcome. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### forge-templates/mcp-scrub-pii.ts.tpl

- Lines 1–9. Match bearer credentials and representative contact and payment formats. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc6750.html).
- Lines 10–20. Cap recursive work and string processing before pattern replacement. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace).
- Lines 21–29. Read own array slots without invoking accessors. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/getOwnPropertyDescriptor).
- Lines 30–45. Use a prototype-free result and suppress recognized keys and callable serialization hooks. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/create).

### bin/forge-skill-from-openapi.mjs

- Lines 1105–1167. Explain explicit audit integration for both transports and retain regeneration instructions. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 1227–1234. Resolve the two shared templates relative to the generator and stage both before publication. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 1235–1249. Constrain audit status and require identifying metadata and a fingerprint. [www.sqlite.org](https://www.sqlite.org/lang_createtable.html).
- Lines 1250–1257. Keep lookup indexes and the existing migration path. [www.sqlite.org](https://www.sqlite.org/lang_createindex.html).

### tests/mcp-audit.test.mjs

- Lines 1–13. Discover the checked-in provider directories. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 14–27. Generate a synthetic server in an isolated directory. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 28–39. Apply the migration twice and adapt the prepared statements for local testing. [nodejs.org](https://nodejs.org/api/sqlite.html).
- Lines 40–55. Compare provider sources and migration bytes and verify index creation. [developers.cloudflare.com](https://developers.cloudflare.com/d1/reference/migrations/).
- Lines 56–64. Compile the exact helper pair before import. [www.typescriptlang.org](https://www.typescriptlang.org/tsconfig/module.html).
- Lines 65–77. Preserve successful results and thrown values on unsupported serialization. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify).
- Lines 78–99. Verify stored error labels and credential-independent fingerprints. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 100–124. Use the timer mock only after the stalled write has started. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 125–141. Check bounded input and fixed error labels without changing the original. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).

### rules/mcp-server-hardening.md

- Lines 59–66. Separate best-effort tracking from mandatory durable evidence. [developers.cloudflare.com](https://developers.cloudflare.com/d1/worker-api/prepared-statements/).
- Lines 67–74. Minimize and validate arguments before screening. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 87–96. Log fixed validation diagnostics without private input. [zod.dev](https://zod.dev/api).
- Lines 149–165. Include resolved failures and unavailable storage in integration checks. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### reference/mcp-server-hardening.md

- Lines 55–63. Verify the target binding and migration before integration. [developers.cloudflare.com](https://developers.cloudflare.com/d1/reference/migrations/).
- Lines 64–75. Distinguish timeout from cancellation and check actual record delivery. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/race).
- Lines 186–204. Keep validation messages fixed and use empty audit arguments on rejection. [zod.dev](https://zod.dev/api).

### package.json

- Lines 262–262. Include the implementation guide alongside the packaged generator templates. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).

### hooks/openspec-ownership-precompact.sh

- Lines 1–8. Remind the owner to persist and verify all four records without performing workspace writes. [code.claude.com](https://code.claude.com/docs/en/hooks).

### tests/provider-ownership.test.mjs

- Lines 1–12. Load the fixture runner and directory inspection helper. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 81–96. Exercise repeat invocation and inspect the disposable workspace for writes. [nodejs.org](https://nodejs.org/api/child_process.html).

### mcp-servers/stripe-hardened-mcp/mcp-server/migrations/0001_mcp_tool_calls.sql

- Lines 1–14. Require the audit columns and one of four supported statuses. [sqlite.org](https://www.sqlite.org/lang_createtable.html).
- Lines 15–18. Keep time, tool and actor indexes on the installed table. [sqlite.org](https://www.sqlite.org/lang_createindex.html).
