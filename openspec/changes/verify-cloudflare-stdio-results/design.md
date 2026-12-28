# Cloudflare adapter evidence

## Decision

The built-in Cloudflare adapter now treats a manifest, a preview and an applied report as different outcomes. The local template comes from the sibling module. Named applications must confirm every requested name exactly once. The cache tool accepts whole-zone purges only when explicitly selected.

Each list returns a single response envelope, including the provider’s continuation metadata. The tests substitute the transport before loading the runner. These checks establish request construction and local interpretation only.

## Section research

### mcp-servers/paperclip-mcp-stdio-runner.mjs

- Lines 361–379. Keep the same configured API method precedence as the zone CLI. [Cloudflare](https://developers.cloudflare.com/fundamentals/api/how-to/make-api-calls/).
- Lines 380–387. Build a fixed v4 origin and use a bounded request without following redirects. [Node.js](https://nodejs.org/api/url.html).
- Lines 388–395. Check HTTP success and the response envelope before returning provider data. [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok).
- Lines 396–402. Reject empty or ambiguous named selections before starting a child process. [Node.js](https://nodejs.org/api/child_process.html).
- Lines 403–414. Pass separate arguments, bound subprocess execution and preserve structured failure output. [Node.js](https://nodejs.org/api/child_process.html).
- Lines 415–429. Require a preview flag for manifest-only success. Compare reported zone identities and counts to the selection. [MCP](https://modelcontextprotocol.io/specification/2026-07-28/server/tools).
- Lines 430–448. Expose numbered zone pages and document the page size ceiling. [Cloudflare](https://developers.cloudflare.com/api/resources/zones/methods/list/).
- Lines 449–460. List the account’s Worker scripts using the non-paged endpoint. [Cloudflare](https://developers.cloudflare.com/api/resources/workers/subresources/scripts/methods/list/).
- Lines 461–473. Expose the D1 inventory page as an integer. [Cloudflare](https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/list/).
- Lines 474–488. Declare SQL and positional statement parameters separately. [Cloudflare](https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/query/).
- Lines 489–501. Preserve numbered namespace pages. [Cloudflare](https://developers.cloudflare.com/api/resources/kv/subresources/namespaces/methods/list/).
- Lines 502–515. Describe the mutually exclusive cache purge scopes explicitly. [Cloudflare](https://developers.cloudflare.com/api/resources/cache/methods/purge/).
- Lines 516–529. Limit the generic operation to relative API paths with JSON envelopes. [Cloudflare](https://developers.cloudflare.com/fundamentals/api/how-to/make-api-calls/).
- Lines 530–542. Expose the opaque continuation cursor used for bucket listing. [Cloudflare](https://developers.cloudflare.com/api/resources/r2/subresources/buckets/methods/list/).
- Lines 543–555. Describe one Pages project page per request. [Cloudflare](https://developers.cloudflare.com/api/resources/pages/subresources/projects/methods/list/).
- Lines 556–568. Pass through gateway page selection. [Cloudflare](https://developers.cloudflare.com/api/resources/ai_gateway/methods/list/).
- Lines 569–581. Allow selection of a single Access application page. [Cloudflare](https://developers.cloudflare.com/api/resources/zero_trust/subresources/access/subresources/applications/methods/list/).
- Lines 582–588. Describe the Worker generator as a local operation. [Cloudflare](https://developers.cloudflare.com/workers/runtime-apis/handlers/fetch/).
- Lines 589–605. Offer an explicit preview and distinguish named targets from full runs. [Cloudflare](https://developers.cloudflare.com/fundamentals/api/reference/limits/).
- Lines 606–613. Keep declared posture separate from measured coverage. [Cloudflare](https://developers.cloudflare.com/ruleset-engine/rulesets-api/view/).
- Lines 614–627. Resolve each list to the corresponding account endpoint and validate the account identifier. [Cloudflare](https://developers.cloudflare.com/fundamentals/api/how-to/make-api-calls/).
- Lines 628–641. Preserve the selected page number, domain name and zone page size. [Cloudflare](https://developers.cloudflare.com/api/resources/zones/methods/list/).
- Lines 642–651. Encode cursor values without interpretation and check bucket response structure. [Cloudflare](https://developers.cloudflare.com/api/resources/r2/subresources/buckets/methods/list/).
- Lines 652–661. Reject a D1 result if any statement lacks confirmation. [Cloudflare](https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/query/).
- Lines 662–676. Require an explicit whole-zone selection or a valid nonempty URL list. Verify the purge receipt. [Cloudflare](https://developers.cloudflare.com/api/resources/cache/methods/purge/).
- Lines 677–681. Keep generic GET requests body-free. [Cloudflare](https://developers.cloudflare.com/fundamentals/api/how-to/make-api-calls/).
- Lines 682–686. Use the sibling generator to return actual Worker source without deployment. [Cloudflare](https://developers.cloudflare.com/workers/runtime-apis/handlers/fetch/).
- Lines 687–702. Compute rule and setting counts from the local policy. No configured zone or gateway totals are inferred. [Cloudflare](https://developers.cloudflare.com/ruleset-engine/rulesets-api/view/).
- Lines 703–708. Keep operation errors in the shared MCP tool result contract. [MCP](https://modelcontextprotocol.io/specification/2026-07-28/server/tools).

### tests/cloudflare-stdio-results.test.mjs

- Lines 1–9. Resolve the checked-in runner through its module URL. [Node.js](https://nodejs.org/api/esm.html).
- Lines 10–22. Build disposable home and script fixtures without any installed accounts. [Node.js](https://nodejs.org/api/fs.html).
- Lines 23–33. Substitute deterministic HTTP and statement outcomes and record requests locally. [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok).
- Lines 34–41. Construct individual protocol requests with unique identifiers. [MCP](https://modelcontextprotocol.io/specification/2026-07-28/server/tools).
- Lines 42–54. Check child exit, parse replies by ID and compare the local journal. [Node.js](https://nodejs.org/api/child_process.html).
- Lines 55–63. Exercise omitted, conflicting, invalid and valid purge scopes. [Cloudflare](https://developers.cloudflare.com/api/resources/cache/methods/purge/).
- Lines 64–70. Require errors on both failed envelopes and failed statements. [Cloudflare](https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/query/).
- Lines 71–82. Compare decoded cursor values and preserve pagination metadata. [Cloudflare](https://developers.cloudflare.com/api/resources/r2/subresources/buckets/methods/list/).
- Lines 83–97. Check manifest counts and inspect actual generated Worker source. [Cloudflare](https://developers.cloudflare.com/workers/runtime-apis/handlers/fetch/).
- Lines 98–110. Exercise valid, incomplete, empty and preview selections. [MCP](https://modelcontextprotocol.io/specification/2026-07-28/server/tools).
- Lines 111–128. Simulate child failures and verify their phase evidence survives the adapter. [Node.js](https://nodejs.org/api/child_process.html).
- Lines 129–144. Compare the executed API URLs and statement parameters with the input. [Node.js](https://nodejs.org/api/url.html).
