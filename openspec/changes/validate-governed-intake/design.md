# Governed pipeline intake

The caller supplies a trusted host and an untrusted JSON request. A successful parse alone cannot establish the runtime types.
A string used as a research allowlist would split into characters when passed to Set. Reject the malformed list before importing the host.

## Section evidence

### bin/evidence-gated-orchestrator.ts

- Lines 319–335. Validate required fields at runtime because [Node type stripping](https://nodejs.org/api/typescript.html) does not enforce the TypeScript interface.
- Lines 426–442. Check query, topic, domain and budget. [Safe integer checks](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger) reject fractions and overflow.
- Lines 443–466. Require [arrays](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/isArray) for evidence, specialists and approved rails. Preserve prompt text verbatim.
- Lines 467–490. Recheck direct calls before adapters. Apply the same domain checks to generated plans. [Set construction](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set/Set) consumes iterable entries.
- Lines 786–805. Use a fatal [UTF-8 decoder](https://nodejs.org/api/util.html#class-utiltextdecoder) for files and streaming input. Flush incomplete terminal sequences.
- Lines 806–820. Defer [module evaluation](https://nodejs.org/api/esm.html) until intake succeeds. Existing host and downstream policy checks remain authoritative.

### bin/prompt-hydration-entry.mjs

- Lines 41–52. Preserve split UTF-8 characters and reject invalid sequences at the [JSON interchange boundary](https://www.rfc-editor.org/rfc/rfc8259.html#section-8.1).
- Lines 106–130. Parse the validated bytes once in the wrapper and forward the matching request through [child stdin](https://nodejs.org/api/child_process.html). Keep malformed JSON out of diagnostics.

### tests/prompt-hydration-entrypoints.test.ts

- Lines 1–6. Use a [temporary directory](https://nodejs.org/api/fs.html#fsmkdtempsyncprefix-options) per host and clean up on assertion failures.
- Lines 97–107. Supply a complete fixture for the governed handoff. [Node TypeScript execution](https://nodejs.org/api/typescript.html) accepts erasable annotations.
- Lines 108–139. Exercise invalid requests via file and stdin. Verify module startup independently from [process status](https://nodejs.org/api/child_process.html).
- Lines 140–166. Test matching requests, mismatches and malformed input across the [Bun runtime](https://bun.sh/docs/runtime/standards) boundary.
