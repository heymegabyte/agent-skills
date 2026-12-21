# PostHog adapter evidence

## Scope and verification

- The compiled server failed seven offline checks before the fix. All eight now pass, including method and route checks for every listed operation.
- The shared request and golden suites passed 159 tests. The broader MCP catalog passed 221 tests including those suites.
- The SDK uses real stdio with synthetic fetch responses. No live tenant, credential, permission, network cancellation or provider acceptance was tested.
- The byte budgets and required fields are local adapter policy. Nested query semantics remain with PostHog. Successful content may include personal data.
- Restore the previous adapter revision to roll back. Keep the project configured explicitly across upgrades.

### mcp-servers/posthog-hardened-mcp/mcp-server/src/index.ts

- Lines 1–16. MCP adapter provenance. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 17–20. Provide static tool errors. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 21–29. Require a bare HTTPS origin. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 30–34. Combine request cancellation and deadline. [nodejs.org](https://nodejs.org/api/globals.html).
- Lines 35–60. Reject redirects and discard unsuccessful bodies. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Request/redirect).
- Lines 61–90. Count response bytes through stream completion and release the reader. [nodejs.org](https://nodejs.org/api/webstreams.html).
- Lines 91–92. Use strict runtime objects. [v3.zod.dev](https://v3.zod.dev/).
- Lines 93–101. Runtime validation for dashboard pagination and search. [posthog.com](https://posthog.com/docs/api/dashboards).
- Lines 102–118. Runtime validation for event filters and result bounds. [posthog.com](https://posthog.com/docs/api/events).
- Lines 119–143. Runtime validation for insight filters and pagination. [posthog.com](https://posthog.com/docs/api/insights).
- Lines 144–152. Runtime validation for insight query body separated from format. [posthog.com](https://posthog.com/docs/api/insights).
- Lines 153–164. Runtime validation for person filters under the environment scope. [posthog.com](https://posthog.com/docs/api/persons).
- Lines 165–170. Runtime validation for nonempty query envelope. [posthog.com](https://posthog.com/docs/api/queries).
- Lines 171–179. Runtime validation for cohort name and filter payload. [posthog.com](https://posthog.com/docs/api/cohorts).
- Lines 180–193. Runtime validation for experiment filters and paging. [posthog.com](https://posthog.com/docs/api/experiments).
- Lines 194–205. Runtime validation for experiment name and associated flag. [posthog.com](https://posthog.com/docs/api/experiments).
- Lines 206–220. Runtime validation for flag listing parameters. [posthog.com](https://posthog.com/docs/api/feature-flags).
- Lines 221–231. Runtime validation for flag key on creation. [posthog.com](https://posthog.com/docs/api/feature-flags).
- Lines 232–237. Runtime validation for positive flag identifier in the path. [posthog.com](https://posthog.com/docs/api/feature-flags).
- Lines 238–249. Runtime validation for partial update without the path identifier. [posthog.com](https://posthog.com/docs/api/feature-flags).
- Lines 250–261. Initialize the tool inventory. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 262–279. Published schema for dashboard pagination and search. [posthog.com](https://posthog.com/docs/api/dashboards).
- Lines 280–302. Published schema for event filters and result bounds. [posthog.com](https://posthog.com/docs/api/events).
- Lines 303–332. Published schema for insight filters and pagination. [posthog.com](https://posthog.com/docs/api/insights).
- Lines 333–347. Published schema for insight query body separated from format. [posthog.com](https://posthog.com/docs/api/insights).
- Lines 348–364. Published schema for person filters under the environment scope. [posthog.com](https://posthog.com/docs/api/persons).
- Lines 365–376. Published schema for nonempty query envelope. [posthog.com](https://posthog.com/docs/api/queries).
- Lines 377–391. Published schema for cohort name and filter payload. [posthog.com](https://posthog.com/docs/api/cohorts).
- Lines 392–410. Published schema for experiment filters and paging. [posthog.com](https://posthog.com/docs/api/experiments).
- Lines 411–428. Published schema for experiment name and associated flag. [posthog.com](https://posthog.com/docs/api/experiments).
- Lines 429–448. Published schema for flag listing parameters. [posthog.com](https://posthog.com/docs/api/feature-flags).
- Lines 449–465. Published schema for flag key on creation. [posthog.com](https://posthog.com/docs/api/feature-flags).
- Lines 466–482. Published schema for positive flag identifier in the path. [posthog.com](https://posthog.com/docs/api/feature-flags).
- Lines 483–509. Published schema for partial update without the path identifier. [posthog.com](https://posthog.com/docs/api/feature-flags).
- Lines 510–513. Count serialized input bytes. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 514–518. Select credentials and scope. [posthog.com](https://posthog.com/docs/api/personal-api-keys).
- Lines 519–527. Check configuration and propagate cancellation. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/basic/utilities/cancellation).
- Lines 528–541. Request routing for dashboard pagination and search. [posthog.com](https://posthog.com/docs/api/dashboards).
- Lines 542–563. Request routing for event filters and result bounds. [posthog.com](https://posthog.com/docs/api/events).
- Lines 564–595. Request routing for insight filters and pagination. [posthog.com](https://posthog.com/docs/api/insights).
- Lines 596–608. Request routing for insight query body separated from format. [posthog.com](https://posthog.com/docs/api/insights).
- Lines 609–625. Request routing for person filters under the environment scope. [posthog.com](https://posthog.com/docs/api/persons).
- Lines 626–634. Request routing for nonempty query envelope. [posthog.com](https://posthog.com/docs/api/queries).
- Lines 635–642. Request routing for cohort name and filter payload. [posthog.com](https://posthog.com/docs/api/cohorts).
- Lines 643–661. Request routing for experiment filters and paging. [posthog.com](https://posthog.com/docs/api/experiments).
- Lines 662–669. Request routing for experiment name and associated flag. [posthog.com](https://posthog.com/docs/api/experiments).
- Lines 670–692. Request routing for flag listing parameters. [posthog.com](https://posthog.com/docs/api/feature-flags).
- Lines 693–700. Request routing for flag key on creation. [posthog.com](https://posthog.com/docs/api/feature-flags).
- Lines 701–710. Request routing for positive flag identifier in the path. [posthog.com](https://posthog.com/docs/api/feature-flags).
- Lines 711–719. Request routing for partial update without the path identifier. [posthog.com](https://posthog.com/docs/api/feature-flags).
- Lines 720–726. Reject invalid arguments without echoing their values. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 727–738. Keep diagnostics separate from stdio messages. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).

### mcp-servers/posthog-hardened-mcp/mcp-server/test/stdio.test.mjs

- Lines 1–25. Simulate fetch responses and delayed completion. [nodejs.org](https://nodejs.org/api/globals.html).
- Lines 26–54. Connect the child and check error envelopes. [github.com](https://github.com/modelcontextprotocol/typescript-sdk).
- Lines 55–62. Inspect advertised schema restrictions. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 63–80. Verify insight payload and partial flag update. [posthog.com](https://posthog.com/docs/api/insights).
- Lines 81–86. Reject multibyte overflow. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 87–93. Exercise response boundary and slow body. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Response/body).
- Lines 94–98. Check private markers stay out of failures. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 99–114. Reject malformed tool calls. [v3.zod.dev](https://v3.zod.dev/).
- Lines 115–125. Exercise unsafe origins and absent scope. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 126–159. Assert all thirteen routes and HTTP methods. [nodejs.org](https://nodejs.org/api/test.html).

### mcp-servers/posthog-hardened-mcp/README.md

- Lines 1–5. Explain scoped access. [posthog.com](https://posthog.com/docs/api/personal-api-keys).
- Lines 6–19. Build from the lock and test offline. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-ci/).
- Lines 20–26. Describe instance and ID migration. [posthog.com](https://posthog.com/docs/api).
- Lines 27–34. Document limits, writes and sensitive results. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### mcp-servers/posthog-hardened-mcp/mcp-server/README.md

- Lines 1–9. Inventory scope and availability. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 10–18. Build and connect over stdio. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 19–33. Describe the tool inventory including PATCH. [posthog.com](https://posthog.com/docs/api/feature-flags).
- Lines 34–38. Document local verification. [nodejs.org](https://nodejs.org/api/test.html).

### tests/recording-server.mjs

- Lines 1–14. Keep the in-process fixture distinct from SDK subprocess tests. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 15–22. Expose the UTF-8 decoder and synthetic credentials. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 23–31. Assert one captured request per successful call. [nodejs.org](https://nodejs.org/api/test.html).
