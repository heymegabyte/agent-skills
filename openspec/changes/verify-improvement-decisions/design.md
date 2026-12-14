## Decision

Use one capacity rule in both ranking paths. Replay bounded histories locally before trusting completion. The orchestrator review covers only its changed import and review loop.

## Section research

### bin/recursive-improvement.ts

- Lines 1–26. Typed inputs carry a policy and a decision per proposal. Runtime checks cover numbers that static types admit. [ts](https://www.typescriptlang.org/docs/handbook/2/objects.html), [schema](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 27–33. Preserve non-Latin letters and combining marks in normalized identifiers. Keep the ASCII digest format. [norm](https://unicode.org/reports/tr15/), [unicode](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape), [digest](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 34–46. Require positive total weight, bounded scores and valid work limits before any selection. [num](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite), [int](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 47–67. Reserve each fingerprint once and reject non-finite scores before threshold comparisons. [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set), [num](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 68–81. Stable confidence order determines which eligible row wins. Preserve original ledger order and give capacity rejections a reason. [sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort), [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 82–100. Stop after the second empty wave and avoid calling the proposer after the cap. [int](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 101–135. Retain evidence, permissions, conflicts, objective checks and source identifiers for proposed work. [ts](https://www.typescriptlang.org/docs/handbook/2/objects.html), [trace](https://www.nasa.gov/reference/6-2-requirements-management/).
- Lines 136–166. Persist event order, winner sets, reopenings and reset positions separately from the current status. [replay](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing), [schema](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 167–187. Use the existing deterministic JSON serialization for local change detection. It supplies no proof of authorship. [digest](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 188–223. Rank eligible candidates once and copy nested values before returning a digest-bound snapshot. [clone](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone), [sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort), [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 224–248. Gate entry on a completed run and cross-check accepted scores, limits and trace IDs before compilation. [trace](https://www.nasa.gov/reference/6-2-requirements-management/), [digest](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 249–265. Verify saved state on both sides of file replacement and start a clean history bound to the phase. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 266–280. Require nonempty distinct IDs and strictly increasing timestamps at millisecond resolution. [date](https://www.rfc-editor.org/rfc/rfc3339), [clock](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/now), [schema](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 281–306. Validate winner membership. Recompute evidence identity independently of ordering and chain each receipt to its predecessor. [replay](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing), [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set), [digest](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 307–322. Only changed evidence or coverage can reopen a converged review. Record when that reset occurred. [replay](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing), [date](https://www.rfc-editor.org/rfc/rfc3339).
- Lines 323–338. Rebuild all transitions to catch altered receipts even when the outer digest was recalculated. [replay](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing), [digest](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 339–346. Verify the replay on save and reload. The local file writer assumes one owner. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 347–364. Preserve accepted identifiers in scenarios, requirements and proposed delivery tasks. Refuse empty promotion. [trace](https://www.nasa.gov/reference/6-2-requirements-management/), [schema](https://json-schema.org/understanding-json-schema/reference/array).

### bin/evidence-gated-orchestrator.ts

- Lines 9–16. Use a promise-based delay for fast consecutive reviews. [timers](https://nodejs.org/docs/latest-v24.x/api/timers.html), [clock](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/now).
- Lines 671–700. Give a local clock tick time to advance before requesting the next snapshot. Preserve the actual provider timestamp and eight-round limit. [clock](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/now), [timers](https://nodejs.org/docs/latest-v24.x/api/timers.html), [clone](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone).

### tests/recursive-improvement.test.ts

- Lines 1–18. Check the accepted set and rejection count across weak, repetitive and over-budget suggestions. [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [num](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 19–26. Verify that a winner resets the empty-round count. [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [replay](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
- Lines 27–35. Reject invalid policies, score values and empty titles. [num](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite), [int](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 36–48. Check duplicate ordering, distinct language titles and capacity reasons. [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set), [unicode](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape), [sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort).
- Lines 49–53. Fail on any extra callback after the final round. [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [int](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).

### tests/recursive-improvement-phase.test.ts

- Lines 1–34. Load stable inputs and delivery schemas under the native test runtime. [types](https://nodejs.org/docs/latest-v24.x/api/typescript.html), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 35–55. Check authority, mutation detection and cleanup after persistence tests. [digest](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 56–72. Verify promotion without treating proposed tasks as delivered. [trace](https://www.nasa.gov/reference/6-2-requirements-management/), [schema](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 73–87. Reject records without objective evidence and incomplete runs. [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [trace](https://www.nasa.gov/reference/6-2-requirements-management/).
- Lines 88–106. Distinguish two fresh receipts and reset the streak after new winners. [replay](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing), [digest](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 107–132. Test changing evidence, reopening and persisted reset offsets. [replay](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 133–165. Keep model proposals separate from admission and verify cited evidence and response receipts. [clone](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone), [trace](https://www.nasa.gov/reference/6-2-requirements-management/), [digest](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 166–176. Mutate the original input after ranking and check the accepted task remains usable. [clone](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone), [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 177–191. Exercise blank evidence, duplicate IDs, premature reopening, replay and absent winners. [date](https://www.rfc-editor.org/rfc/rfc3339), [schema](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 192–201. Recompute the enclosing digest after changing one nested receipt. The outer digest alone must not authorize convergence. [digest](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [json](https://www.rfc-editor.org/rfc/rfc8259), [replay](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
