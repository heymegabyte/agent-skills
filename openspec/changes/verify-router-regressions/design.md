# Run router regressions in a temporary home

A one-token budget removed an expected trigger. The original suite also wrote to a caller-selected telemetry file. The wrapper supplies both settings deliberately and checks for any leftover state.

## Section research

### bin/__tests__/skill_router_test.py

- Lines 1–26. Load the adjacent router with predictable defaults and restore the import path. Preserve the interpreter’s package location. [import](https://docs.python.org/3/library/importlib.html), [mock](https://docs.python.org/3/library/unittest.mock.html), [site](https://docs.python.org/3/library/site.html).
- Lines 27–32. Reap outstanding child processes on failure. [sub](https://docs.python.org/3/library/subprocess.html).
- Lines 33–62. Restore patches and clean up temporary files even after setup errors. Block provider calls and freeze only the router clock. [unit](https://docs.python.org/3/library/unittest.html), [stack](https://docs.python.org/3/library/contextlib.html), [temp](https://docs.python.org/3/library/tempfile.html), [mock](https://docs.python.org/3/library/unittest.mock.html).
- Lines 63–67. Close test connections even when an assertion fails. [sql](https://docs.python.org/3/library/sqlite3.html), [unit](https://docs.python.org/3/library/unittest.html).
- Lines 68–107. Use rule and evidence fixtures with deterministic serialization and a reproducible integrity digest. [yaml](https://pyyaml.org/wiki/PyYAMLDocumentation), [json](https://docs.python.org/3/library/json.html), [sha](https://docs.python.org/3/library/hashlib.html).
- Lines 108–118. Assert the source directory, default budget, schema version and nested mandatory fields. [file](https://docs.python.org/3/library/pathlib.html), [schema](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 119–161. Verify complete CLI arguments and prove malformed invocations never reach routing. [mock](https://docs.python.org/3/library/unittest.mock.html), [unit](https://docs.python.org/3/library/unittest.html).
- Lines 162–180. Match whole pack words and exclude helper commands. [re](https://docs.python.org/3/library/re.html).
- Lines 181–197. Check mapped tool destinations exist and point at the consolidated browser test contract. [file](https://docs.python.org/3/library/pathlib.html), [unit](https://docs.python.org/3/library/unittest.html).
- Lines 198–224. Exercise token boundaries, inline YAML lists and glob semantics. [re](https://docs.python.org/3/library/re.html), [yaml](https://pyyaml.org/wiki/PyYAMLDocumentation), [glob](https://docs.python.org/3/library/fnmatch.html).
- Lines 225–261. Test pruning, content invalidation, dependency changes and derived descriptions. [sql](https://docs.python.org/3/library/sqlite3.html), [sha](https://docs.python.org/3/library/hashlib.html), [yaml](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 262–291. Separate session identities and ignore malformed history, including invalid UTF-8. [file](https://docs.python.org/3/library/pathlib.html), [json](https://docs.python.org/3/library/json.html).
- Lines 292–316. Check the last live second, first expired second and atomic replacement failure. [time](https://docs.python.org/3/library/time.html), [os](https://docs.python.org/3/library/os.html), [mock](https://docs.python.org/3/library/unittest.mock.html).
- Lines 317–331. Use twelve real worker processes to exercise serialized session updates. Register cleanup immediately after each launch. [sub](https://docs.python.org/3/library/subprocess.html), [tx](https://sqlite.org/lang_transaction.html), [unit](https://docs.python.org/3/library/unittest.html).
- Lines 332–347. Verify deduplication, the exact update timestamp, session separation and path containment. [file](https://docs.python.org/3/library/pathlib.html), [time](https://docs.python.org/3/library/time.html).
- Lines 348–368. Compare lexical ranking and tie stability under repeated queries. The scoring implementation is local. [bm](https://www.sqlite.org/fts5.html), [unit](https://docs.python.org/3/library/unittest.html).
- Lines 369–392. Capture the synthetic request without opening a connection. Check token headers and account selection. [urllib request](https://docs.python.org/3/library/urllib.request.html), [mock](https://docs.python.org/3/library/unittest.mock.html).
- Lines 393–412. Fingerprint synthetic package manifests and project configuration with exact paths. [json](https://docs.python.org/3/library/json.html), [glob](https://docs.python.org/3/library/fnmatch.html).
- Lines 413–430. Use small budgets to check that dependencies remain complete. [sql](https://docs.python.org/3/library/sqlite3.html), [unit](https://docs.python.org/3/library/unittest.html).
- Lines 431–441. Check both sides of the router’s five-minute clock tolerance and its exclusive expiry instant. [stamp](https://www.rfc-editor.org/rfc/rfc3339), [time](https://docs.python.org/3/library/time.html).
- Lines 442–461. Recompute digests on invalid examples to exercise structural constraints independently. [schema](https://json-schema.org/understanding-json-schema/reference/object), [array](https://json-schema.org/understanding-json-schema/reference/array), [sha](https://docs.python.org/3/library/hashlib.html).
- Lines 462–482. Check citation propagation and resolved and missing dependency outcomes. [array](https://json-schema.org/understanding-json-schema/reference/array), [unit](https://docs.python.org/3/library/unittest.html).
- Lines 483–542. Require scope-specific evidence attribution and reject modified, foreign or stale artifacts. [sha](https://docs.python.org/3/library/hashlib.html), [stamp](https://www.rfc-editor.org/rfc/rfc3339), [unit](https://docs.python.org/3/library/unittest.html).
- Lines 543–596. Keep cross-environment failures separate from future-dated and invalid nested evidence. [stamp](https://www.rfc-editor.org/rfc/rfc3339), [schema](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 597–628. Check duplicated evidence identifiers and invalid budget state separately. [array](https://json-schema.org/understanding-json-schema/reference/array), [schema](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 629–656. Exercise routing tags without direct IDs and require a valid artifact after research. [json](https://docs.python.org/3/library/json.html), [unit](https://docs.python.org/3/library/unittest.html).
- Lines 657–676. Constrain the budget and distinguish a product brief from a narrow fix. [mock](https://docs.python.org/3/library/unittest.mock.html), [unit](https://docs.python.org/3/library/unittest.html).
- Lines 677–703. Read real rule and skill sources and require the trigger reason across engineering prompts. [file](https://docs.python.org/3/library/pathlib.html), [unit](https://docs.python.org/3/library/unittest.html).
- Lines 704–720. Verify the complete telemetry field set and exact prompt digest. [json](https://docs.python.org/3/library/json.html), [sha](https://docs.python.org/3/library/hashlib.html).
- Lines 721–751. Compare every indexed route against parsed YAML and preserve the scope of nested keys. [yaml](https://pyyaml.org/wiki/PyYAMLDocumentation), [file](https://docs.python.org/3/library/pathlib.html).
- Lines 752–780. Keep the last database snapshot when catalog access or metadata parsing fails. [sql](https://docs.python.org/3/library/sqlite3.html), [yaml](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 781–812. Check the actual input prefix, cache reuse, pruning and model invalidation. [vec](https://developers.cloudflare.com/workers-ai/models/bge-base-en-v1.5/), [sha](https://docs.python.org/3/library/hashlib.html), [mock](https://docs.python.org/3/library/unittest.mock.html).
- Lines 813–851. Discard stale results and verify rollback when a database trigger aborts a write. [tx](https://sqlite.org/lang_transaction.html), [rollback](https://www.sqlite.org/lang_createtrigger.html).
- Lines 852–857. Test profile defaults separately from explicit budget overrides. [mock](https://docs.python.org/3/library/unittest.mock.html), [os](https://docs.python.org/3/library/os.html).
- Lines 858–881. Reject invalid vectors, confirm the mocked request ran, check lexical fallback and rank a valid control. [vec](https://developers.cloudflare.com/workers-ai/models/bge-base-en-v1.5/), [math](https://docs.python.org/3/library/math.html), [mock](https://docs.python.org/3/library/unittest.mock.html).
- Lines 882–927. Exercise both a failed member and a successful rebuild. Inspect persisted embeddings and timestamps. [sql](https://docs.python.org/3/library/sqlite3.html), [tx](https://sqlite.org/lang_transaction.html).
- Lines 928–929. Preserve the standalone suite entry point. [unit](https://docs.python.org/3/library/unittest.html).

### tests/router-regressions.test.mjs

- Lines 1–10. Locate the shipped suite relative to the wrapper so extraction paths can contain spaces. [node](https://nodejs.org/api/test.html), [fs](https://nodejs.org/api/fs.html).
- Lines 11–13. Create a disposable working directory and register teardown before spawning Python. [node](https://nodejs.org/api/test.html), [fs](https://nodejs.org/api/fs.html).
- Lines 14–24. Bound execution, disable bytecode writes and retain the user package location across home changes. [child](https://nodejs.org/api/child_process.html), [cmd](https://docs.python.org/3/using/cmdline.html), [site](https://docs.python.org/3/library/site.html).
- Lines 25–31. Supply synthetic conflicting settings without passing credentials into the suite. [child](https://nodejs.org/api/child_process.html), [os](https://docs.python.org/3/library/os.html).
- Lines 32–39. Validate process success, a nonempty complete count, an unskipped result and an untouched home. [assert](https://nodejs.org/api/assert.html), [unit](https://docs.python.org/3/library/unittest.html), [fs](https://nodejs.org/api/fs.html).

## External boundary

- Run `node --test tests/router-regressions.test.mjs` with Python 3 and PyYAML 6 on PATH. For an extracted package copy only the Node wrapper into its tests directory.
- Mocks check local request construction, ranking and persistence. They provide no evidence about a live embedding service or production traffic.
