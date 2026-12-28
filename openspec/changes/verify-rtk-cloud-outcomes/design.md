# Cloud receipt outcomes

A successful export and a confirmed observation answer different questions.
Only a unique remote match counts as already present. A warning has its own
counter. A preview reports a pending claim even when the observation is absent.

The journal protects one local profile. Its writer commits before sending.
A crash between commit and POST can leave an unsent receipt pending. Investigate
pending IDs against remote records before any manual recovery. A preview reads
a snapshot and reserves nothing. Offline fixtures exercise these paths without
contacting the hosted collector or demonstrating live ingestion.

## Section review

### control-plane/rtk-opencode-graph-cloud.py

- Lines 1–31. Load the local receipt definitions. [docs.python.org](https://docs.python.org/3/library/runpy.html).
- Lines 32–36. Keep authenticated requests on the intended origin. [docs.python.org](https://docs.python.org/3/library/urllib.request.html).
- Lines 37–55. Reject duplicate keys and nonfinite values during decoding. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 56–60. Reject zero span identifiers derived from trace prefixes. [www.w3.org](https://www.w3.org/TR/trace-context/).
- Lines 61–65. Check file ownership, link count and permissions. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 66–80. Allow absent state in preview and scope handle cleanup. [docs.python.org](https://docs.python.org/3/library/contextlib.html).
- Lines 81–85. Serialize writers with a nonblocking exclusive lock. [docs.python.org](https://docs.python.org/3/library/fcntl.html).
- Lines 86–100. Open existing preview databases read-only and create state only for writers. [www.sqlite.org](https://www.sqlite.org/uri.html).
- Lines 101–115. Validate exporter counts and separate warnings from rejections. [raw.githubusercontent.com](https://raw.githubusercontent.com/open-telemetry/opentelemetry-proto/main/opentelemetry/proto/collector/trace/v1/trace_service.proto).
- Lines 116–161. Bind the projected fields to validated receipt identities. [opentelemetry.io](https://opentelemetry.io/docs/specs/otel/trace/api/).
- Lines 162–180. Keep receipt retrieval separate from delivery. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 181–207. Limit retry to readback requests. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 208–223. Require a complete lookup with zero or one exact observation. [langfuse.com](https://langfuse.com/docs/api-and-data-platform/features/public-api).
- Lines 224–273. Encode validated rows using the OTLP JSON representation. [protobuf.dev](https://protobuf.dev/programming-guides/json/).
- Lines 274–284. Consult the local claim after checking remote identity. [docs.python.org](https://docs.python.org/3/library/sqlite3.html).
- Lines 285–290. Encode before claiming and persist the claim before sending. [www.sqlite.org](https://www.sqlite.org/lang_conflict.html).
- Lines 291–302. Keep partial success warnings visible without replay. [opentelemetry.io](https://opentelemetry.io/docs/specs/otlp/).
- Lines 303–328. Preserve collector options and preview selection. [docs.python.org](https://docs.python.org/3/library/argparse.html).
- Lines 329–355. Validate route-specific input before obtaining credentials. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 356–366. Scope the authorization header to the collector. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc7617).
- Lines 367–387. Keep route journals separate and close state on failure. [docs.python.org](https://docs.python.org/3/library/contextlib.html).

### control-plane/rtk-codex-graph-cloud.py

- Lines 1–21. Reuse the shared collector through its local module path. [docs.python.org](https://docs.python.org/3/library/runpy.html).
- Lines 22–47. Validate Codex identity and counts before export. [www.w3.org](https://www.w3.org/TR/trace-context/).
- Lines 48–85. Retain Codex-specific span attributes. [protobuf.dev](https://protobuf.dev/programming-guides/json/).
- Lines 86–103. Validate CLI inputs before delivery. [docs.python.org](https://docs.python.org/3/library/argparse.html).
- Lines 104–115. Build credentials separately from receipt content. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc7617).
- Lines 116–134. Consult the Codex journal in both modes and handle failures. [docs.python.org](https://docs.python.org/3/library/sqlite3.html).

### control-plane/tests/test_rtk_cloud_outcomes.py

- Lines 1–39. Prepare isolated test fixtures. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 40–48. Require no submission after malformed lookup. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 49–60. Check that preview and encoding failure leave no claim. [docs.python.org](https://docs.python.org/3/library/sqlite3.html).
- Lines 61–74. Prevent replay after uncertain acknowledgement. [opentelemetry.io](https://opentelemetry.io/docs/specs/otlp/).
- Lines 75–89. Exercise malformed and ambiguous wire values. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 90–94. Cover invalid span prefixes. [www.w3.org](https://www.w3.org/TR/trace-context/).
- Lines 95–116. Verify read-only lookup and unsafe path rejection. [www.sqlite.org](https://www.sqlite.org/uri.html).
- Lines 117–133. Distinguish valid warnings and invalid rejection counts. [raw.githubusercontent.com](https://raw.githubusercontent.com/open-telemetry/opentelemetry-proto/main/opentelemetry/proto/collector/trace/v1/trace_service.proto).
- Lines 134–140. Reject incomplete pages as evidence of absence. [langfuse.com](https://langfuse.com/docs/api-and-data-platform/features/public-api).
- Lines 141–171. Exercise both CLI paths with mocked credentials and temporary journals. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).

### tests/rtk-cloud-outcomes.test.mjs

- Lines 1–5. Register the collector regression suite in the catalog. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 6–11. Bound the Python subprocess and propagate failures. [nodejs.org](https://nodejs.org/api/child_process.html).
