# Design

The dashboard runs local producers in declaration order. Unrated review lists remain MEDIUM. A breached budget receives HIGH because the standalone command treats a breach as a CI failure. The dashboard remains advisory. Each child gets 30 seconds. The 32 MiB check limits ingestion after capture, with temporary disk use proportional to producer output.

### bin/audit-all.mjs

- Lines 1–22. Resolve an ordered list of sibling executables through the current Node runtime. [module](https://nodejs.org/api/esm.html#importmetadirname) [child](https://nodejs.org/api/child_process.html)
- Lines 23–47. Derive counts from arrays and verify reported totals with strict equality. [json](https://www.rfc-editor.org/rfc/rfc8259.html) [jsobj](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwn)
- Lines 48–53. Validate integer token counts and check flags against the actual ceilings. [jsnum](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger)
- Lines 54–96. Dispatch by producer and reconcile its severity, candidate or budget fields before aggregation. [json](https://www.rfc-editor.org/rfc/rfc8259.html) [jsnum](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger)
- Lines 97–121. Capture synchronous writes in a private temporary directory. Close the descriptor and remove output even after errors or timeouts. [process](https://nodejs.org/api/process.html#processexitcode) [child](https://nodejs.org/api/child_process.html) [files](https://nodejs.org/api/fs.html)
- Lines 122–136. Reject unsuccessful children before decoding JSON. Keep diagnostics separate from the output stream. [encoding](https://encoding.spec.whatwg.org/) [json](https://www.rfc-editor.org/rfc/rfc8259.html) [cli](https://clig.dev/)
- Lines 137–154. Include successful rows in the totals and render skipped status consistently across both formats. [cli](https://clig.dev/) [process](https://nodejs.org/api/process.html#processexitcode)

### tests/audit-summary.test.mjs

- Lines 1–29. Exercise the CLI with stub producers in a disposable directory and assert cleanup after every run. [test](https://nodejs.org/api/test.html) [files](https://nodejs.org/api/fs.html) [child](https://nodejs.org/api/child_process.html)
- Lines 30–55. Assert all producer shapes, aggregate severity and human display. [tests](https://nodejs.org/api/assert.html) [json](https://www.rfc-editor.org/rfc/rfc8259.html)
- Lines 56–75. Mix broken children with successful large output and check that skipped rows do not affect totals. [child](https://nodejs.org/api/child_process.html) [process](https://nodejs.org/api/process.html#processexitcode) [tests](https://nodejs.org/api/assert.html)
