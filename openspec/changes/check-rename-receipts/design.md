# Preserve rename evidence across validation

Verify the pinned MCP version and tools capability before sending a tool call. Keep the summary visible inside the serialized excerpt budget. Validate invariant JSON keys and final UTF-8 bytes before writing. Use a disposable local worker and mocked evidence retrieval.

## Section research

Ranges refer to the original files.

### control-plane/tests/test_serena_task_rename.py

- Lines 1–36. Keep fixture [cleanup](https://docs.python.org/3/library/unittest.html) and isolate the import path.
- Lines 37–50. Preserve the missing-worker fallback and clean checkout assertion using [Git status](https://git-scm.com/docs/git-status).
- Lines 51–79. Simulate a valid [initialization](https://modelcontextprotocol.io/specification/2025-03-26/basic/lifecycle) and [tool reply](https://modelcontextprotocol.io/specification/2025-03-26/server/tools) before testing the indexing warning.
- Lines 80–98. Leave optional runtime checks behind [skipUnless](https://docs.python.org/3/library/unittest.html).
- Lines 99–135. Preserve isolated [patch validation](https://git-scm.com/docs/git-apply) and the independent client check.
- Lines 136–152. Extend idempotence checks to [duplicate keys](https://docs.python.org/3/library/json.html) and final [byte length](https://docs.python.org/3/library/pathlib.html).
- Lines 153–158. Retain the required validation command and the existing [failure assertions](https://docs.python.org/3/library/unittest.html).
- Lines 159–168. Check [counter totals](https://docs.python.org/3/library/collections.html) and use an [async mock](https://docs.python.org/3/library/unittest.mock.html) for late summary retrieval.
- Lines 169–184. Compare bytes against [filtered Git content](https://git-scm.com/docs/git-cat-file), retaining CRLF and spacing checks.
- Lines 185–252. Keep native signature checks opt-in, preserve [noEmit](https://www.typescriptlang.org/tsconfig/noEmit.html) and require visible summary counts.

### bin/serena-task-rename.py

- Lines 61–181. Reject an unsupported version or missing tools object per [MCP capability negotiation](https://modelcontextprotocol.io/specification/2025-03-26/basic/lifecycle).
- Lines 357–398. Use [object_pairs_hook](https://docs.python.org/3/library/json.html) and check the resulting [bytes](https://docs.python.org/3/library/pathlib.html) before editing.
- Lines 399–458. Verify the returned [serialized JSON](https://docs.python.org/3/library/json.html) excerpt still contains the retrieved summary.
