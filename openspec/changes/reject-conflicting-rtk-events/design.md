## Event handling

Treat the session and part identifiers as one key. Canonicalize the event type, part and applicable native route before computing an in-memory digest. Changes to envelope timestamps or object key order are harmless. Reject different event bodies, field types and duplicate JSON keys without emitting private content. Preserve the existing observation count limit.

### control-plane/rtk-metrics.py

- Lines 1–57. Check equal vector lengths explicitly to support Python 3.9. [docs.python.org](https://docs.python.org/3/library/functions.html#zip).
- Lines 58–115. Separate private storage checks and version detection from database accounting. [sqlite.org](https://sqlite.org/uri.html).
- Lines 116–142. Reject repeated fields and preserve numeric types in event records. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 143–171. Skip non-JSON launcher text while rejecting ambiguous structured observations. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 172–225. Read session data in a scoped transaction without writing to the native store. [sqlite.org](https://sqlite.org/uri.html).
- Lines 226–267. Compare fixed-size digests of sorted JSON for each stable identity. [docs.python.org](https://docs.python.org/3/library/hashlib.html).
- Lines 268–389. Aggregate only after the observation passes identity checks. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 390–432. Validate discovery counters independently of measured savings. [github.com](https://github.com/rtk-ai/rtk).
- Lines 433–506. Preserve separate cache and input totals for retained Claude usage. [docs.anthropic.com](https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching).
- Lines 507–541. Keep observed provider usage distinct from fallback estimates. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 542–581. Check command partitions and keep native estimates separate. [developers.openai.com](https://developers.openai.com/codex/app-server/).
- Lines 582–816. Validate per-run measurements before including them in fleet summaries. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 817–922. Check journal rows and bound telemetry reads. [docs.python.org](https://docs.python.org/3/library/sqlite3.html).
- Lines 923–948. Summarize retained recovery stores without exposing their contents. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 949–1056. Count command events separately from provider token observations. [developers.openai.com](https://developers.openai.com/codex/app-server/).
- Lines 1057–1122. Keep single-run labels separate from aggregate options. [docs.python.org](https://docs.python.org/3/library/argparse.html).
- Lines 1123–1195. Fail malformed input without exposing private payloads. [docs.python.org](https://docs.python.org/3/library/json.html).

### control-plane/tests/test_metrics_totals.py

- Lines 1–46. Exercise aggregate records in temporary stores. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 47–119. Preserve partial measurements and isolation of invalid traces. [www.sqlite.org](https://www.sqlite.org/lang_with.html).
- Lines 120–134. Verify both input orders and a harmless timestamp change. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 135–147. Distinguish routes, shell receipts and separate sessions. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 148–158. Reject ambiguous fields in direct records and embedded stdout chunks. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 159–163. Reject missing and extra values before building the counter map. [docs.python.org](https://docs.python.org/3/library/functions.html#zip).
