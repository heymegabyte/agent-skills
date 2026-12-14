## Decision

- Match bin/gen-mcp-registry.mjs and the implementation inventory defined in 13-observability-and-growth/mcp-server-registry.md. Private runtime routing remains separate.
- Use the local three-suite rule for continuity. A suite count cannot prove execution or quality. Tool surface digests remain the generator's responsibility.
- Keep syntax advice at medium confidence. Indirect fetch calls, wrappers, aliases and cross-block flow require manual review.
- The local inventory matched 18 servers. Seventeen fell below the suite target, including eight hardened servers. Five require manual response review.

## Section research

### bin/audit-mcp-fleet.mjs

- Lines 1–13. Use the bundled TypeScript parser in the local ESM CLI. Inspect text without importing server entry points. [module](https://nodejs.org/api/esm.html), [babel](https://babeljs.io/docs/babel-parser).
- Lines 14–17. Preserve four finding fields for audit-all.mjs and distinguish local variant names from published tools. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 18–28. Sort directory entries deterministically. Treat ENOENT as empty only for the optional evals directory. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort), [err](https://nodejs.org/api/errors.html).
- Lines 29–33. Read regular files as UTF-8 JSON. The caller reports parse failures without embedding the source. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 34–49. Validate the generated count, unique names and nonnegative file counts. A malformed inventory blocks comparison. [json](https://www.rfc-editor.org/rfc/rfc8259), [array](https://json-schema.org/understanding-json-schema/reference/array), [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 50–63. Compare membership in both directions and compare raw file counts with the generated snapshot. [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set), [sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort).
- Lines 64–77. Match the generator's top-level JSON scope. Track file totals, usable suites and distinct case IDs separately. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [array](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 78–92. Require the server name and a nonempty test array. Commit case IDs only after every ID and tool field passes. [array](https://json-schema.org/understanding-json-schema/reference/array), [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 93–106. Report unavailable coverage as null. Apply the existing three-file target to validated suites and preserve severity by variant. [err](https://nodejs.org/api/errors.html), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 107–117. Traverse source directories in order. Exclude generated output, dependencies, declarations and test code. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [path](https://nodejs.org/api/path.html).
- Lines 118–131. Record direct awaited fetch bindings in the current statement list. Ignore strings and comments. [babel](https://babeljs.io/docs/babel-parser), [ast](https://babeljs.io/docs/babel-types).
- Lines 132–148. Recognize an exiting negative ok check on the same variable. Advise on unchecked literal content results. [fetch](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [ast](https://babeljs.io/docs/babel-types).
- Lines 149–161. Visit TypeScript blocks and switch cases independently. Use one-based syntax locations for findings. [ast](https://babeljs.io/docs/babel-types), [babel](https://babeljs.io/docs/babel-parser).
- Lines 162–182. Require the generated index.ts entry point. Surface missing sources and parsing failures explicitly. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [path](https://nodejs.org/api/path.html), [babel](https://babeljs.io/docs/babel-parser).
- Lines 183–190. Group the possible HTTP response mismatches by server. The heuristic provides review locations only. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [fetch](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok).
- Lines 191–209. Classify paired base directories and standalone hardened variants in disk order without changing either. [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set), [sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort).
- Lines 210–218. Accept an explicit project root for isolated audits, reject unknown flags and fail on an empty fleet. [util](https://nodejs.org/api/util.html), [path](https://nodejs.org/api/path.html), [module](https://nodejs.org/api/esm.html).
- Lines 219–238. Derive group sizes and confidence totals from the same findings. Preserve dashboard fields and include case counts. [json](https://www.rfc-editor.org/rfc/rfc8259), [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 239–254. Emit the complete report before natural exit. High confidence affects the exit code only in CI mode. [proc](https://nodejs.org/docs/latest-v24.x/api/process.html), [stream](https://nodejs.org/api/stream.html).
- Lines 255–261. Keep invocation and discovery errors machine-readable in JSON mode and always return failure. [err](https://nodejs.org/api/errors.html), [proc](https://nodejs.org/docs/latest-v24.x/api/process.html).

### tests/mcp-fleet-audit.test.mjs

- Lines 1–14. Resolve the CLI by module location and define minimal synthetic inventory entries and suites. [module](https://nodejs.org/api/esm.html), [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 15–25. Install the generated directory layout in a temporary root with automatic teardown. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 26–40. Capture both output streams, distinguish process errors from audit status and decode the response. [child](https://nodejs.org/api/child_process.html), [json](https://www.rfc-editor.org/rfc/rfc8259), [assert](https://nodejs.org/api/assert.html).
- Lines 41–53. Mix paired servers, an unpaired variant, a non-server directory and an unrelated home file. Reconcile confidence totals. [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set), [assert](https://nodejs.org/api/assert.html).
- Lines 54–64. Verify one file containing three cases remains below the local file threshold without causing a high finding. [array](https://json-schema.org/understanding-json-schema/reference/array), [assert](https://nodejs.org/api/assert.html).
- Lines 65–76. Reject duplicate, misattributed, malformed and empty suites. Check the text report too. [json](https://www.rfc-editor.org/rfc/rfc8259), [array](https://json-schema.org/understanding-json-schema/reference/array), [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 77–93. Cover metadata, duplicate names, missing counterparts and stale file counts with explicit negative controls. [json](https://www.rfc-editor.org/rfc/rfc8259), [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set), [assert](https://nodejs.org/api/assert.html).
- Lines 94–115. Compare direct responses, a guard, inert comments and a multiline return. Invalid production TypeScript must affect CI. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [babel](https://babeljs.io/docs/babel-parser), [fetch](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok).
- Lines 116–124. Parse all 3,000 orphan findings after a failing exit and check the unknown-option path. [proc](https://nodejs.org/docs/latest-v24.x/api/process.html), [stream](https://nodejs.org/api/stream.html), [child](https://nodejs.org/api/child_process.html).
- Lines 125–130. An empty fleet produces structured failure even outside CI. [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 131–142. Three distinct suites satisfy the target while nested support data stays outside the inventory. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [assert](https://nodejs.org/api/assert.html).
- Lines 143–154. Distinguish unavailable evidence from absent suites. Require an explicit source diagnostic. [err](https://nodejs.org/api/errors.html), [assert](https://nodejs.org/api/assert.html).
