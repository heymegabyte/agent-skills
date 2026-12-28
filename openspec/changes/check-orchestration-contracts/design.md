# Architect assignment validation

Derive the trusted source type and runtime allowlist from one constant. Check required own fields and reject extra receipt keys. Reuse the recorded instant validator. Preserve the current assignment digest format and the caller's responsibility to supply independent authority evidence.

## Section research

Ranges refer to the original files.

### tests/orchestration-contracts.test.ts

- Lines 1–10. Use the [Node filesystem API](https://nodejs.org/api/fs.html) for the temporary run directory.
- Lines 11–18. Compare eligible families against the schema and require a [closed object](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 19–32. Retain positive and invalid run fixtures and the [date-time format](https://www.rfc-editor.org/rfc/rfc3339.html#section-5.6).
- Lines 33–45. Exercise the persisted snapshot and use [test cleanup](https://nodejs.org/api/test.html) after failures as well as success.
- Lines 46–63. Keep [specific error assertions](https://nodejs.org/api/assert.html) for tampering and replay.
- Lines 64–76. Test creation and direct validation with invalid data because [TypeScript type checks](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html) do not run on JSON input.
- Lines 77–83. Preserve the existing [negative assertions](https://nodejs.org/api/assert.html) for missing and blocked evidence.

### bin/validate-architect-assignment.ts

- Lines 1–6. Mirror the trusted source union at runtime per the [TypeScript handbook](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html).
- Lines 7–16. Match the [required fields](https://json-schema.org/understanding-json-schema/reference/object) and calendar checks from schemas/orchestration-run.schema.json lines 212–237 and bin/validate-schema-instance.ts lines 7–14. [Date.parse](https://tc39.es/ecma262/multipage/numbers-and-dates.html#sec-date.parse) alone accepts a date without a time.
- Lines 18–23. Preserve the single validation path for creation. Check both positive and negative cases using [strict assertions](https://nodejs.org/api/assert.html).

### Related run state

- bin/orchestration-run-state.ts lines 88–168 and 962–1054 bind transitions and prior receipts. Preserve separate [assertions](https://nodejs.org/api/assert.html) for those checks.
- Lines 1055–1103 validate serialized snapshots before replacement. Keep [filesystem cleanup](https://nodejs.org/api/fs.html) scoped to the temporary test directory.
