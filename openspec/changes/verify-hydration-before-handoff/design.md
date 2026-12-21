# Evidence at the hydration boundary

An incomplete child response previously passed when its dimension names and a few
top-level fields matched. The explicit wrapper now applies the repository schema
validator, checks the nearest checkout and original request, and resolves decision
references against a unique evidence inventory. The nearest checkout may be an
ancestor of the invoking directory. A trusted handoff must still identify the same
invocation directory and prompt.

The local validator supports a subset of JSON Schema. Structural checks and matching
references cannot prove that a provider actually performed research. The reviewed
fixtures use pinned published specification pages, simulated observation dates and
a synthetic RepoMix revision. They do not establish a current protocol recommendation.

## Operator notes

- Supply one nonblank trigger and an optional nonnegative integer depth. Matching
  depth aliases remain compatible. Invalid values reject the request before suppression.
- A revision cannot contain the identity separator `#`. Existing coverage lists accept
  nonblank strings. Keep a stable ID and change the evidence revision for fresh work.
- The native hook returns a fixed suppression notice without embedding caller text.
  Hook failure status reports an error to the client and does not enforce host policy.
- The wrapper captures hydrator stderr and emits fixed failure messages. The explicitly
  selected trusted host still owns its output streams. A successful hydration receipt
  establishes context preparation only.

## Section review

### bin/prompt-hydration-entry.mjs

- Lines 1–12. Resolve resources relative to the installed entry module. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 13–28. Inspect parsed tokens for repeated options. [nodejs.org](https://nodejs.org/api/util.html#utilparseargsconfig).
- Lines 29–41. Require a recognized harness and both handoff paths. [nodejs.org](https://nodejs.org/api/util.html#utilparseargsconfig).
- Lines 42–53. Decode streamed input with a fatal final flush. [nodejs.org](https://nodejs.org/api/util.html#class-utiltextdecoder).
- Lines 54–67. Check the request record and require a nonblank prompt. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 68–84. Keep covered, invalid and excessive depth outcomes distinct. [nodejs.org](https://nodejs.org/api/process.html#process_exit_code).
- Lines 85–94. Match nearest checkout resolution for nested directories. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 95–105. Register the installed dependency loader only when required and deregister it after validation. [nodejs.org](https://nodejs.org/api/module.html#moduleregisterhooksoptions).
- Lines 106–113. Check prompt, mode, unique dimensions and meaningful applicability gaps. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 114–123. Match provenance and ensure decision references resolve to supplied evidence. [www.w3.org](https://www.w3.org/TR/prov-dm/).
- Lines 124–135. Pipe bounded child output and isolate failure diagnostics. [nodejs.org](https://nodejs.org/api/child_process.html#child_processexecfilesyncfile-args-options).
- Lines 136–140. Decode result bytes strictly before interpreting the object. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc3629).
- Lines 141–154. Parse the governed input once and compare its checkout and prompt. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 155–167. Send the inspected bytes over stdin and report the host exit status. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 168–179. Return a limited receipt and use fixed failure messages. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).

### bin/prompt-hydration-hook.mjs

- Lines 1–15. Keep the native event contract specific to Claude. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 16–26. Reject malformed or truncated UTF-8 hook requests. [nodejs.org](https://nodejs.org/api/util.html#class-utiltextdecoder).
- Lines 27–41. Check the prompt and compatibility alias before use. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 42–51. Keep untrusted trigger text out of the additional context. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html).
- Lines 52–60. Report invalid metadata and depth overflow before launching a child. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 61–78. Pipe prompt input and bound hydration output. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 79–91. Use the router stdin protocol and explicit encoding. [docs.python.org](https://docs.python.org/3/library/sys.html#sys.stdin).
- Lines 92–104. Resolve the shortlist against selected routing results. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 105–115. Return context without claiming delivery and keep errors private. [code.claude.com](https://code.claude.com/docs/en/hooks).

### bin/maintenance-recursion.mjs

- Lines 1–8. Validate supplied integer depth aliases before choosing a value. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 9–13. Distinguish absent trigger metadata from malformed maintenance. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwn).
- Lines 14–22. Normalize revision and trigger boundaries without ambiguous separators. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/trim).
- Lines 23–34. Validate all coverage entries before deduplication. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 35–43. Reject invalid requests and suppress an equivalent covered identity only. [docs.github.com](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow).

### bin/mcp-catalog-scope.ts

- Lines 1–12. Keep capability, requirement, task and selection IDs stable. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 13–17. Expose discovery, filtering and detail behavior. [modelcontextprotocol.io](https://modelcontextprotocol.io/registry/about).
- Lines 18–20. Preserve provenance through ingestion and updates. [modelcontextprotocol.io](https://modelcontextprotocol.io/registry/versioning).
- Lines 21–23. Identify contributors, moderators and administrators. [modelcontextprotocol.io](https://modelcontextprotocol.io/registry/authentication).
- Lines 24–27. Separate installation context from actual execution. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 28–31. Match plural account terms at word boundaries only for catalog prompts. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Word_boundary_assertion).
- Lines 32–33. Copy evidence arrays per requirement to avoid cross-record mutations. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Spread_syntax).
- Lines 34–41. Keep conditional account work and pending selection explicit. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization).

### fixtures/prompt-hydration/operational-contract/scenarios.json

- Lines 1–8. Keep the hover repair focused on preserving behavior. [www.w3.org](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html).
- Lines 9–24. Enumerate the sparse dimension inventory. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 25–38. Preserve the archived core capability subset and check the two additional requirements in the full catalog fixture. [modelcontextprotocol.io](https://modelcontextprotocol.io/registry/authentication).
- Lines 39–45. Keep the correction confined to its requested scope. [code.claude.com](https://code.claude.com/docs/en/hooks).

### fixtures/prompt-hydration/operational-contract/research-receipts.json

- Lines 1–11. Use an actual published protocol revision for the simulated current observation. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25).
- Lines 12–21. Declare exactly which repository files the synthetic bundle describes. [repomix.com](https://repomix.com/guide/configuration).
- Lines 22–33. Pin a real historical revision and use the observation date to exercise expiry. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2024-11-05).

### tests/maintenance-recursion-guards.test.ts

- Lines 1–13. Exercise the JavaScript guard alongside the typed run state. [nodejs.org](https://nodejs.org/api/typescript.html).
- Lines 14–25. Check all supported maintenance kinds with changed and unchanged revisions. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 26–31. Keep unrelated active work eligible. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 32–47. Verify suppression checkpoints leave independent work ready. [docs.aws.amazon.com](https://docs.aws.amazon.com/step-functions/latest/dg/redrive-executions.html).
- Lines 48–57. Check changed evidence and the recursion limit. [docs.github.com](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow).
- Lines 58–72. Reject malformed identities, lists and depths while allowing the exact boundary. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).

### tests/prompt-hydration-entrypoints.test.ts

- Lines 1–8. Resolve typed fixtures using explicit extensions. [nodejs.org](https://nodejs.org/api/typescript.html).
- Lines 9–29. Compare declared interception with the configured native hook. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 30–49. Invoke every explicit harness with a narrow request. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 50–63. Check the expanded matrix on material work. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 64–84. Verify recursive suppression in both transports. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 85–115. Reject malformed request bytes before adapter startup without echoing fragments. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 116–139. Reject duplicate options and unsupported values. [nodejs.org](https://nodejs.org/api/util.html#utilparseargsconfig).
- Lines 140–169. Supply the validator and loader in the isolated incomplete-child fixture. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 170–187. Check that native context cannot contain the caller marker. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html).
- Lines 188–203. Prepare an isolated package and obtain a genuine response. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 204–213. Establish an accepted control before mutating individual fields. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 214–231. Reject mismatched checkout, coverage, plan and evidence before host setup. [www.w3.org](https://www.w3.org/TR/prov-dm/).
- Lines 232–239. Reject private child diagnostics and invalid output without relaying either. [nodejs.org](https://nodejs.org/api/child_process.html#child_processexecfilesyncfile-args-options).

### tests/prompt-hydration-contract.red.test.ts

- Lines 1–12. Run actual typed hydration and deliberation modules. [nodejs.org](https://nodejs.org/api/typescript.html).
- Lines 13–25. Load the three controlled scenario shapes. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 26–37. Build minimal scoped checkout files and register cleanup. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 38–47. Compare the ordered evidence provenance projection. [www.w3.org](https://www.w3.org/TR/prov-dm/).
- Lines 48–57. Check each evidence reference against the unique ID set. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 58–62. Read local synthetic research observations. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 63–79. Verify the material result against the schema and intended outcome. [json-schema.org](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 80–92. Contrast the narrow and material scenario sizes. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 93–105. Require one decision per dimension and check applicable gaps. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 106–119. Verify narrow scope exclusions against a keyed matrix. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 120–130. Check assumptions for risk, scope and attribution. [www.nist.gov](https://www.nist.gov/itl/ai-risk-management-framework).
- Lines 131–142. Prove ledger isolation from later edits. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone).
- Lines 143–151. Exercise confidence boundaries and inconsistent dispositions. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 152–163. Preserve unresolved authority for consequential changes. [www.nist.gov](https://www.nist.gov/itl/ai-risk-management-framework).
- Lines 164–175. Create both paths represented by the synthetic repository receipt. [repomix.com](https://repomix.com/guide/configuration).
- Lines 176–188. Recompute receipt identity from ordered evidence fields. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 189–203. Keep research text separate from loaded instructions. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html).
- Lines 204–214. Exclude unrelated research from focused changes. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 215–223. Reject stale observations before selection. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 224–237. Exercise path canonicalization, deduplication and scope limits. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 238–245. Check both clock boundaries and invalid calendar dates. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc3339).
- Lines 246–263. Exercise only the available fixture provider and capture its input. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 264–277. Verify a single-provider result makes no independent review claim. [www.w3.org](https://www.w3.org/TR/prov-dm/).
- Lines 278–290. Link selected coverage to unique catalog requirements. [modelcontextprotocol.io](https://modelcontextprotocol.io/registry/about).
- Lines 291–298. Check correction scope and explicit exclusions. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 299–315. Require regression and impact sections with resolvable evidence. [www.w3.org](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html).
- Lines 316–325. Compare both catalog fixtures with the declared schema inventory. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/enum).
- Lines 326–338. Exercise plural account terms and mutate an individual evidence list. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Spread_syntax).

### tests/prompt-hydrator.test.ts

- Lines 1–18. Import the actual typed orchestration and formatting functions. [nodejs.org](https://nodejs.org/api/typescript.html).
- Lines 19–32. Register cleanup immediately after allocating each checkout. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 33–45. Read live local fixture context and verify stable evidence identities. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 46–63. Exercise redacted diagnostics and unresolved decision boundaries. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 64–78. Bind controlled review receipts to local file contents. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 79–89. Reject stale findings and edited source artifacts. [www.w3.org](https://www.w3.org/TR/prov-dm/).
- Lines 90–101. Keep account, invitation and page workflows represented. [www.notion.com](https://www.notion.com/help/sharing-and-permissions).
- Lines 102–107. Track export gaps and unresolved source evidence. [www.notion.com](https://www.notion.com/help/export-your-content).
- Lines 108–117. Check generated change artifacts and remove the temporary output root. [github.com](https://github.com/Fission-AI/OpenSpec).
- Lines 118–133. Keep a hover fix separate from product expansion. [www.w3.org](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html).
- Lines 134–150. Distinguish high-risk architecture from changing provider information. [www.nist.gov](https://www.nist.gov/itl/ai-risk-management-framework).
- Lines 151–167. Distinguish discovered sources from verified decisions. [www.w3.org](https://www.w3.org/TR/prov-dm/).
- Lines 168–187. Exercise the native prompt event as context preparation. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 188–205. Test planning and responsibility selection without launching workers. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 206–225. Distinguish planned capacity from observed dispatch receipts. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 226–240. Keep deployment unverified and compilation blocked when authority is missing. [www.w3.org](https://www.w3.org/TR/prov-dm/).
