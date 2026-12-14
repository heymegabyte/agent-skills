## Review by routing stage

The following ranges cover bin/skill-router.py in this revision. The base at 55bfce85 had 1,303 lines. Product signals, thresholds and model choice remain local policy.

- Lines 1–98 resolve the [catalog path](https://docs.python.org/3/library/pathlib.html), state directory and provider budget. Tests use temporary state and simulated providers.
- Lines 99–156 use the shared [YAML loader](https://pyyaml.org/wiki/PyYAMLDocumentation) and field checks. The existing suite compares catalog metadata with parsed source.
- Lines 157–183 and 218–252 check the [768 component model](https://developers.cloudflare.com/workers-ai/models/bge-base-en-v1.5/) and [finite vector norm](https://docs.python.org/3/library/math.html). Keep corrupt vectors out of retrieval.
- Lines 184–217 and 253–361 publish metadata under [SQLite transaction control](https://docs.python.org/3/library/sqlite3.html). Separate connections see [other committed writes](https://sqlite.org/isolation.html), so reopening the database can change the catalog.
- Lines 362–515 inspect [npm dependencies](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/) and [Wrangler file types](https://developers.cloudflare.com/workers/wrangler/configuration/). This is heuristic detection. Text matching can include comments in JSONC.
- Lines 516–549 and 1219–1244 partition history by project and session, serialize updates and use [atomic replacement](https://docs.python.org/3/library/os.html). Existing tests cover competing processes and expiry.
- Lines 550–656 cover canonical two-space pack lists, tool prefixes and [escaped trigger text](https://docs.python.org/3/library/re.html). Pack helpers stay outside the selected context.
- Lines 657–727 skip empty vector stores and order ties by identifier. Keep local [BM25 parameters](https://lucene.apache.org/core/9_12_2/core/org/apache/lucene/search/similarities/BM25Similarity.html) and restore lexical search when all semantic scores miss the threshold.
- Lines 728–803 use [multi-key sorting](https://docs.python.org/3/howto/sorting.html) and charge shared dependencies once. Existing tests cover missing prerequisites and truncation.
- Lines 804–829 use [shell-style matching](https://docs.python.org/3/library/fnmatch.html) on the project path and its basename alongside the typed project signals.
- Lines 830–1003 check [timestamp syntax](https://www.rfc-editor.org/rfc/rfc3339.html), scope and evidence integrity. Reject repeated fields at every depth because [Python JSON decoding](https://docs.python.org/3/library/json.html) otherwise retains the last value.
- Lines 1004–1218 use a [private in-memory database](https://www.sqlite.org/inmemorydb.html) with the same discovered records and validated vectors. [Explicit cleanup](https://docs.python.org/3/library/contextlib.html) closes it even on errors. No disk lock spans provider calls.
- Lines 1245–1314 parse [command arguments](https://docs.python.org/3/library/sys.html) once. Reject missing values, repeated value options and unknown flags. Apply the same prompt bound to direct input and stdin.

## Verification

- tests/skill-router-contract.test.py lines 1–46 isolate roots and replace the catalog during fingerprinting. Check the original selection, dependency and cost while the shared index contains the second catalog.
- Lines 47–72 cover empty storage, weak scores, a qualifying semantic match and reversed SQLite row order.
- Lines 73–93 cover rejected options, input limits and duplicate nested evidence fields.
- All seven new tests passed along with 52 existing router tests, one platform fingerprint test, 22 deterministic routing cases and both seven-reference budget profiles.
- The extra in-memory copy costs space proportional to the catalog and vectors. This check covers database publication races. Independent edits to pack files during a route and live model quality remain unverified.
