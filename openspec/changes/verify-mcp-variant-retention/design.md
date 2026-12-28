# Retain tested server variants

## Decision

The eight pairs supply 338 ordered names per side. The offline handler runner at tests/mcp-golden.test.mjs explicitly requires all sixteen targets. Keep the audit decision independent from the test execution allowlist so an inventory edit cannot authorize a module to run.

The generator still owns canonical selection. Recompute both digests without loading server modules. A complete static suite count supports retention only. The golden runner separately establishes execution. PostHog illustrates the limit of name parity because its variants take project identifiers from different places. [PostHog API](https://posthog.com/docs/api).

## Section research

### bin/audit-mcp-fleet.mjs

- Lines 1–18. Keep read-only inspection and explicit flag handling. [Arguments](https://nodejs.org/api/util.html).
- Lines 19–34. Sort directory entries and distinguish missing optional paths from invalid file types. [Filesystem](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 35–65. Preserve complete registry rows and clear partial results after a malformed record. [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 66–107. Count complete suites separately from test IDs and reject repeated identifiers before adding them to the total. [Tests](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 108–118. Traverse regular TypeScript sources while excluding declaration and test files. [Directory entries](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 119–150. Check direct fetch status tests and terminal branches within one statement list. [HTTP success](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok).
- Lines 151–163. Visit nested blocks and switch cases in the parsed module without evaluation. [Parser](https://babeljs.io/docs/babel-parser).
- Lines 164–192. Report unreadable source separately from possible unchecked responses. [Tool errors](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 193–205. Compare both static ordered name digests and nonempty counts against the generated inventory. [Hashing](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 206–242. Retain reviewed regression targets only after canonical direction, independent suite counts and source checks agree. [Tool discovery](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 243–249. Fail on an orphaned reviewed target even when registry membership matches disk. [Assertions](https://nodejs.org/api/assert.html).
- Lines 250–281. Keep unknown pairs advisory and summarize retained pairs separately. [Arguments](https://nodejs.org/api/util.html).
- Lines 282–307. Emit output before exit and retain structured invocation errors. [Process lifecycle](https://nodejs.org/docs/latest-v24.x/api/process.html).

### tests/mcp-fleet-audit.test.mjs

- Lines 1–24. Use disposable fixture paths and remove only the owned tree. [Test cleanup](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 25–40. Capture subprocess output, error and status independently. [Child processes](https://nodejs.org/api/child_process.html).
- Lines 41–53. Preserve the unreviewed pair and standalone findings. [Strict comparisons](https://nodejs.org/api/assert.html).
- Lines 54–64. Distinguish suite totals from case totals. [Test suites](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 65–76. Reject malformed and repeated fixture entries. [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 77–93. Keep broken registry reports structured. [Assertions](https://nodejs.org/api/assert.html).
- Lines 94–115. Check direct response handling against unrelated branches and excluded sources. [Response status](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok).
- Lines 116–124. Exercise large output and invalid CLI flags. [Exit behavior](https://nodejs.org/docs/latest-v24.x/api/process.html).
- Lines 125–131. Verify discovery failure for empty inventories. [Directories](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 132–143. Exclude nested support files from coverage. [Directory entries](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 144–155. Distinguish missing sources and unreadable suite paths. [File types](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 156–172. Copy one real pair into the fixture and check both output formats. [File copy](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 173–188. Mutate registry fields, suite validity and source separately. [Tool definitions](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 189–195. Exercise missing regression targets after inventory regeneration. [Strict assertions](https://nodejs.org/api/assert.html).
