# Prompt hydration evidence

## Decision

Use the public hydration type and connect derived decisions to their original evidence. Exercise source identity, canonicalization and time boundaries with synthetic input. Every checkout belongs to a test context and is removed on completion.

## Verification

The original 14 tests accepted eight independent mutations. Each run left 14 directories. The mutations changed the reproduction, digest, source attribution, timestamp check, catalog references, confidence threshold, ledger copy and provider receipt list.

The 15 revised tests passed. Each mutation then failed its corresponding assertion in isolation. The passing and failing test runs left no checkout directories. These checks use local fixtures and a synthetic conference callback.

## Section research

### tests/prompt-hydration-contract.red.test.ts

- Lines 1–7. Import the test context and teardown primitives from Node. [Test runner](https://nodejs.org/api/test.html).
- Lines 8–12. Use the exported hydration result type so a changed contract surfaces in the test. [TypeScript](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html).
- Lines 13–20. Separate the focused, material and preference scenarios. [JSON Schema objects](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 21–25. Resolve fixture files relative to the module. [ES modules](https://nodejs.org/api/esm.html).
- Lines 26–29. Register checkout cleanup immediately after creation, including failures. [Test runner](https://nodejs.org/api/test.html).
- Lines 30–37. Create the minimal local instructions, project and source files under a unique root. [File system](https://nodejs.org/api/fs.html).
- Lines 38–39. Calculate SHA-256 from the original serialized values. [Crypto](https://nodejs.org/api/crypto.html).
- Lines 40–47. Check evidence identity, attribution and status against the source records. [W3C provenance](https://www.w3.org/TR/prov-dm/).
- Lines 48–57. Require every decision and assumption to resolve to actual evidence. [Set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 58–62. Load synthetic versioned receipts without querying their example sources. [Paths](https://nodejs.org/api/path.html).
- Lines 63–75. Check stage order, original text and both applicability outcomes. [JSON Schema objects](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 76–79. Validate the entire material response against the repository schema. [JSON Schema objects](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 80–92. Compare narrow and material outcomes while preserving schema checks. [Assertions](https://nodejs.org/api/assert.html).
- Lines 93–100. Assert one decision per required dimension. [Set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 101–105. Exercise omitted and included dimensions explicitly because empty arrays can satisfy universal checks. [Array checks](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/every).
- Lines 106–119. Keep unrelated operational dimensions excluded while requiring a repair gap. [JSON Schema arrays](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 120–130. Require attributable assumptions with bounded confidence. [W3C provenance](https://www.w3.org/TR/prov-dm/).
- Lines 131–138. Check persistence and successful state verification before perturbing the input. [Assertions](https://nodejs.org/api/assert.html).
- Lines 139–144. Mutate the input and a saved copy independently to detect aliases and digest drift. [Crypto](https://nodejs.org/api/crypto.html).
- Lines 145–151. Check exact admission at 0.7 and rejection below the boundary. [Assertions](https://nodejs.org/api/assert.html).
- Lines 152–163. Ensure a consequential unresolved decision blocks progress within project scope. [Assertions](https://nodejs.org/api/assert.html).
- Lines 164–176. Check the selected evidence count and the distinction between receipts and instructions. [W3C provenance](https://www.w3.org/TR/prov-dm/).
- Lines 177–186. Reconstruct digest and receipt identity from the canonical fixture fields. [Serialization](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify).
- Lines 187–198. Compare the finding with its attributed source and retained evidence. [W3C provenance](https://www.w3.org/TR/prov-dm/).
- Lines 199–209. Ensure a focused request does not admit unrelated findings. [JSON Schema arrays](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 210–218. Require an explicit rejection for stale research. [Assertions](https://nodejs.org/api/assert.html).
- Lines 219–229. Deduplicate equivalent repository scope and verify the canonical path list. [Repomix](https://repomix.com/guide/configuration).
- Lines 230–231. Reject empty and parent-relative context scopes. [Paths](https://nodejs.org/api/path.html).
- Lines 232–240. Check the exact 30-day and five-minute boundaries, millisecond overflow and an impossible date. [Date parsing](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 241–248. Exercise one eligible provider with a synthetic assignment. [Test runner](https://nodejs.org/api/test.html).
- Lines 249–259. Capture the real input passed to the callback and return a fixed response. [Serialization](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify).
- Lines 260–264. Verify the single execution receipt against both observed digests. [Crypto](https://nodejs.org/api/crypto.html).
- Lines 265–272. Retain the explicit limitation on evidence independence. [W3C provenance](https://www.w3.org/TR/prov-dm/).
- Lines 273–278. Check the catalog’s required capability list against the fixture. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 279–285. Verify one pending selection with the full set of unique requirement references. [JSON Schema arrays](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 286–293. Tie correction scope and its exclusions to retained evidence. [W3C provenance](https://www.w3.org/TR/prov-dm/).
- Lines 294–302. Require the original defect reproduction, checks and preserved behavior. [Assertions](https://nodejs.org/api/assert.html).
- Lines 303–309. Require bounded improvement review and live evidence references for each plan section. [JSON Schema objects](https://json-schema.org/understanding-json-schema/reference/object).
