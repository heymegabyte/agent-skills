# Validate routing cases before dispatch

The previous runner accepted an empty suite. Its payments exclusion referenced a retired rule, so it could never detect a matching trigger.

- Import `load_cases(path, known_ids)` with a path string or Path and a set of router IDs. It returns the original list of validated dictionaries.
- Invalid fixture data raises ValueError. Read failures raise OSError. Only the CLI runs routing.

## Section research

### bin/eval-skill-router.py

- Lines 1–19. Resolve catalog-relative paths, preserve the known assertion names and avoid loading the router on import. [path](https://docs.python.org/3/library/pathlib.html), [runpy](https://docs.python.org/3/library/runpy.html).
- Lines 20–28. Reject duplicate object members before a decoder can discard an assertion. [rfc](https://www.rfc-editor.org/rfc/rfc8259.html), [json](https://docs.python.org/3/library/json.html).
- Lines 29–39. Read UTF-8 and accept a closed version 1 document with a nonempty case list. Booleans cannot stand in for version numbers. [json](https://docs.python.org/3/library/json.html), [object](https://json-schema.org/understanding-json-schema/reference/object), [array](https://json-schema.org/understanding-json-schema/reference/array), [intl](https://docs.python.org/3/library/stdtypes.html#boolean-type-bool).
- Lines 40–49. Reject misspelled fields, blank prompts and duplicate case IDs to keep diagnostics attributable. [object](https://json-schema.org/understanding-json-schema/reference/object), [eval](https://agentskills.io/skill-creation/evaluating-skills).
- Lines 50–65. Require unique known targets within each list, at least one assertion and no conflicting trigger conditions. Fallback selection may satisfy a required ID while its trigger stays forbidden. [array](https://json-schema.org/understanding-json-schema/reference/array), [trigger](https://agentskills.io/skill-creation/optimizing-descriptions), [types](https://docs.python.org/3/library/stdtypes.html).
- Lines 66–74. Load only the adjacent router by its file location and check the loader without relying on runtime assertions. [importlib](https://docs.python.org/3/library/importlib.html).
- Lines 75–93. Reject invalid selections, duplicate IDs, unverified dependencies and empty negative-only results before aggregating reasons. [types](https://docs.python.org/3/library/stdtypes.html), [eval](https://agentskills.io/skill-creation/evaluating-skills).
- Lines 94–105. Validate all cases first. Repeat offline routing and distinguish presence from a trigger match. [trigger](https://agentskills.io/skill-creation/optimizing-descriptions), [eval](https://agentskills.io/skill-creation/evaluating-skills).
- Lines 106–120. Compare ordered rows and retain per-case mismatches with status 1. [types](https://docs.python.org/3/library/stdtypes.html), [status](https://docs.python.org/3/library/sys.html#sys.exit).
- Lines 121–135. Set temporary state before router import and disable telemetry and embeddings. Input and storage failures produce a JSON error with status 2. [temp](https://docs.python.org/3/library/tempfile.html), [os](https://docs.python.org/3/library/os.html), [sql](https://docs.python.org/3/library/sqlite3.html), [status](https://docs.python.org/3/library/sys.html#sys.exit).

### tests/routing-evaluator.test.mjs

- Lines 1–17. Copy the evaluator into a disposable directory and clean up after each test. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 18–39. A local router stub records attempted dispatch and simulates missing dependencies, fallback reasons and repeated results. [trigger](https://agentskills.io/skill-creation/optimizing-descriptions), [eval](https://agentskills.io/skill-creation/evaluating-skills).
- Lines 40–50. Exercise the CLI as a subprocess, checking diagnostics, status and JSON output. [child](https://nodejs.org/api/child_process.html), [assert](https://nodejs.org/api/assert.html).
- Lines 51–72. Reject malformed suites and verify that even a late invalid case prevents dispatch. [object](https://json-schema.org/understanding-json-schema/reference/object), [array](https://json-schema.org/understanding-json-schema/reference/array), [rfc](https://www.rfc-editor.org/rfc/rfc8259.html).
- Lines 73–84. Confirm an importing caller can supply its own known IDs without loading a router. [runpy](https://docs.python.org/3/library/runpy.html), [assert](https://nodejs.org/api/assert.html).
- Lines 85–93. Check trigger exclusions and allow non-trigger selection for the same ID. [trigger](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 94–106. Exercise changed selection order or membership and each type of unmet expectation. [eval](https://agentskills.io/skill-creation/evaluating-skills), [assert](https://nodejs.org/api/assert.html).
- Lines 107–115. Reject duplicated selections and unresolved dependencies even when the expected ID is present. [types](https://docs.python.org/3/library/stdtypes.html), [eval](https://agentskills.io/skill-creation/evaluating-skills).
- Lines 116–121. Prove a silent router cannot pass by avoiding all forbidden targets. [trigger](https://agentskills.io/skill-creation/optimizing-descriptions), [assert](https://nodejs.org/api/assert.html).

## External boundary

Offline selection repeatability covers the current router and its effective budget. It cannot establish hosted model activation, generated answer quality or a provider's native discovery behavior.
