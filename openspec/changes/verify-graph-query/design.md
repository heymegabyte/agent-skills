# Graph query runtime verification

- Five initial tests failed. The staged process could not import graph helpers and the manifest reader omitted the fallback publisher.
- Keep the staged runtime dependency-free beyond Node, Git and Python. The local dispatch contract uses bounded inputs and repository-relative coverage.
- Verify source drift with local Git. Simulate a changing checkpoint and the doctor’s revision read separately. No live graph or gateway session is claimed.

## Section research

### bin/context-graph-query.ts

- Lines 1–11. Resolve static imports locally, including the four analysis helpers needed before argument handling. [esm](https://nodejs.org/api/esm.html).
- Lines 12–22. Select the latest indexed task and check expiry and policy against the active checkpoint. [dates](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 23–30. Separate binding arguments from ordinary query invocation. [process](https://nodejs.org/docs/latest-v24.x/api/process.html).
- Lines 31–41. Check the dispatch attempt and lease holder. Use the earlier expiry for dispatch bindings. [dates](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 42–53. Read state again after worktree capture for both modes before returning serialized evidence. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 54–55. Escape exact symbol names before building graph patterns. [reg](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Character_escape).
- Lines 56–59. Reject drive prefixes and NUL alongside the shared relative-path checks on all host systems. [path](https://nodejs.org/api/path.html).
- Lines 60–73. Reject malformed JSON with a fixed diagnostic and accept only paths and args at the top level. [json](https://www.rfc-editor.org/rfc/rfc8259.html).
- Lines 74–83. Reject extra parameters and require an absolute executable path before state access. [process](https://nodejs.org/docs/latest-v24.x/api/process.html).
- Lines 84–90. Require one to 128 canonical coverage paths and a separate arguments object. [array](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 91–100. Check two to four unique symbols with nonempty qualified segments and covered definitions. [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 101–106. Limit hotspot modules and bound both thresholds before invoking a compiler. [array](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 107–114. Validate impact modes and reject nonboolean include_tests values. [object](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 115–120. Require the code path in coverage while permitting separate literal reference files. [path](https://nodejs.org/api/path.html).
- Lines 121–129. Limit literal, contract and infrastructure inputs independently. [array](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 130–138. Bind the project and generation from the validated checkpoint. [cbm](https://github.com/DeusData/codebase-memory-mcp).
- Lines 139–150. Search connected symbols with an anchored pattern and confirm a supplied definition. [cbm](https://github.com/DeusData/codebase-memory-mcp).
- Lines 151–162. Constrain bidirectional traces and report their relationship scope. [cbm](https://github.com/DeusData/codebase-memory-mcp).
- Lines 163–174. Resolve direct test callers through an escaped alternative pattern. [reg](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Character_escape).
- Lines 175–187. Keep source, contract and infrastructure reads separate and recheck worktree identity. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 188–194. Include optional evidence only when its source was requested. [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 195–204. Preserve slice order across concurrent outbound traces before dependency ordering. [all](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all).
- Lines 205–218. Analyze each distinct hotspot module once and retain unknown complexity. [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 219–224. Check expiry and state before serializing a native or compound reply. [process](https://nodejs.org/docs/latest-v24.x/api/process.html).
- Lines 225–232. Distinguish missing indexes and stale evidence from other compound query failures. [cbm](https://github.com/DeusData/codebase-memory-mcp).
- Lines 233–240. Invoke the publisher with separated arguments and require success before exit 75. [cp](https://nodejs.org/api/child_process.html).
- Lines 241–247. Keep failures on stderr and allow streams to drain through exitCode. [process](https://nodejs.org/docs/latest-v24.x/api/process.html).

### config/context-graph-runtime.json

- Lines 1–4. Include both checkpoint modules for the stripped TypeScript runtime. [types](https://nodejs.org/api/typescript.html).
- Lines 5–12. Ship query helpers, stdio and socket entrypoints alongside the graph adapter. [esm](https://nodejs.org/api/esm.html).
- Lines 13–18. Include the worktree budget module imported through Git reconciliation. [esm](https://nodejs.org/api/esm.html).
- Lines 19–19. Ship the existing local Python publisher used by compound failures. [cp](https://nodejs.org/api/child_process.html).
- Lines 20–24. Include schema, policy configuration and the OpenCode adapter. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).

### control-plane/rtk-doctor.py

- Lines 311–320. Read the manifest blob at the declared revision and preserve support for older absent manifests. [git](https://git-scm.com/docs/git-cat-file).
- Lines 321–338. Match the entire path. Permit exactly the one required Python publisher while retaining uniqueness and size checks. [regex](https://docs.python.org/3/library/re.html).

### tests/graph-query.test.mjs

- Lines 1–22. Use the built-in runner and real worktree and run-state helpers. [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 23–29. Read the declared file list from the checkout. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 30–39. Stage only named files under a disposable directory. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 40–60. Supply a bounded child process with isolated home and explicit arguments. [cp](https://nodejs.org/api/child_process.html).
- Lines 61–70. Verify the staged process emits the same fallback banner as its journal entry. [assert](https://nodejs.org/api/assert.html).
- Lines 71–97. Exercise the revision reader with a simulated blob and reject an unrelated Python file. [regex](https://docs.python.org/3/library/re.html).
- Lines 98–108. Check ambiguous separators, relative components, drives and NUL. [path](https://nodejs.org/api/path.html).
- Lines 109–132. Confirm malformed requests do not publish fallbacks or echo input fragments. [json](https://www.rfc-editor.org/rfc/rfc8259.html).
- Lines 133–159. Isolate a state change between binding reads with disposable module replacements. [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 160–184. Initialize a temporary repository and create a local commit for fingerprinting. [git](https://git-scm.com/docs/git-cat-file).
- Lines 185–209. Persist a registered task and checkpoint with the staged policy version. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 210–219. Confirm binding identity and rejection after untracked source changes. [assert](https://nodejs.org/api/assert.html).
