# Research broker evidence admission

## Contract and decision

- Review used the local theme.tools revision `aef0007fe280aced8160d7000710533a97cadf40`, particularly the broker, service, deep research contracts, research evidence processing and routable research evidence under `packages/crawl-research/src`.
- The service substitutes authenticated grants. Compare all other request fields including authority generation. Never use returned grants to authorize another request.
- Include the request time in the key so refreshed evidence uses a new run. Reusing the same key requires the same request time and scope.
- Only a completed, sufficient report can enter a receipt. Partial, exhausted and cancelled results fail before queueing. The source count is bounded across the hydrated request list. Process timeouts are per invocation.
- Recompute both canonical checksums. Match the source versions, excerpts, citation relationships and observation dates to the retained data. A checksum cannot authenticate the broker or establish that a URL still serves the asserted text.
- Keep the executable, host configuration and checkout trusted. The default runner limits environment variables and terminates its direct child. It is not a sandbox for arbitrary programs. Custom runners must respect the signal.
- A limited mock supplying only a status and findings must now supply the terminal request, full evidence bundle and matching projection. Offline routing must acknowledge the same artifact.

## Verification

- Confidence is 0.93 for the local contract. Exercise fixture mutations, real subprocess behavior and the Python router. The separate interoperability check uses the local producer to process a synthetic retained passage and generate a report and projection.
- No remote research service account, live billing, current page contents or real service credentials were tested. The actual transport remains an operational dependency.

## Section review

### bin/theme-tools-research-rail.ts

- Lines 1–23. Keep tenant, actor, environment, service and authorization generation explicit. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 24–38. Distinguish the broker role when starting child processes. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 39–75. Describe the scoped artifact and findings consumed at the boundary. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html).
- Lines 76–118. Require a report with claim and citation provenance alongside the routing projection. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html).
- Lines 119–146. Limit child environment inheritance and reserve service credentials for the broker. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 147–162. Handle pre-aborted and active deadlines and release cancellation listeners. [nodejs.org](https://nodejs.org/api/globals.html).
- Lines 163–172. Count both output streams and stop on stream failures. [nodejs.org](https://nodejs.org/api/stream.html).
- Lines 173–190. Decode stdout strictly and discard raw stderr. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 191–207. Check text, identifier, digest and list constraints without implicit coercion. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html).
- Lines 208–226. Reject calendar rollover and timestamps without explicit time zones. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 227–240. Rebuild the producer’s canonical digests for the bundle and artifact. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 241–254. Enforce byte limits before parsing process output. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/buffer.html).
- Lines 255–280. Bind retention to the receiving clock and match tenant and environment. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 281–315. Validate routing arrays, dates, confidence and artifact contents. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html).
- Lines 316–348. Require completed reports from the requested run and preserve server resolution of grants. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html).
- Lines 349–365. Match report scope, readiness, unresolved questions and bundle checksum. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 366–384. Check retained source identity, HTTPS URL, freshness and requested domain. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 385–401. Reconstruct excerpts from supported retained citations and reject digest mismatches. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html).
- Lines 402–417. Match projected contradictions against the retained resolution records. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify).
- Lines 418–442. Recompute each claim’s source version and prevent orphaned or reused citations. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 443–460. Snapshot the supplied configuration before asynchronous work. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone).
- Lines 461–500. Check grants, query, source count and elapsed budget before starting a process. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 501–511. Use structured request material to avoid ambiguous scope keys. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify).
- Lines 512–536. Derive a bounded versioned broker request and source requirements. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 537–562. Require a validated reply before retaining any artifact. [nodejs.org](https://nodejs.org/api/globals.html).
- Lines 563–582. Expose only scoped findings and preserve the run identifier in the receipt. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html).
- Lines 583–592. Create private temporary files and check freshness before routing. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 593–619. Pass the prompt through stdin and constrain the offline subprocess. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 620–641. Check the route pass and artifact identity and always remove temporary files. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 642–668. Skip disabled research and enforce the aggregate source budget. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 669–681. Keep approved receipts separate from offline routing output. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html).

### bin/__tests__/theme_tools_research_rail_test.ts

- Lines 1–35. Provide isolated authority, clock and routing fixtures. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 36–62. Define the retained source version and expected artifact structure. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 63–101. Construct time-relative findings, claims and citation data. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 102–148. Generate independent digest fixtures with Unicode text and exponent-form confidence. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify).
- Lines 149–152. Define a successful response and a minimal bounded request. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 153–189. Check private permissions, prompt transport and cleanup. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 190–205. Route a valid fixture through the real Python subprocess. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 206–223. Reject cross-tenant output without surfacing diagnostics. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 224–243. Fail before routing invalid retention metadata. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 244–271. Verify disabled research starts no processes. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 272–290. Refuse incomplete evidence and leave the queue empty. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html).
- Lines 291–347. Exercise CLI hydration through a temporary executable. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 348–401. Mutate run, projection and finding fields independently to prove rejection. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html).
- Lines 402–424. Separate actors and authorization generations. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 425–442. Reject invalid budgets before invoking the provider. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 443–470. Check child-visible variables and restore the test environment. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/process.html).
- Lines 471–507. Exercise output limits, invalid encoding, cancellation and launch errors. [nodejs.org](https://nodejs.org/api/stream.html).
- Lines 508–534. Reject incorrect acknowledgments and remove artifacts after failure. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 535–556. Check expiry after a response and hide provider failure details. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 557–577. Allow server-resolved grants while rejecting changed authority. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 578–600. Prevent excessive combined budgets before dispatch. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
