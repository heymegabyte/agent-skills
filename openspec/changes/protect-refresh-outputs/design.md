## Generation verification

Schema 3 separates workspaces and corpus content even at identical revisions. Refreshing creates a new generation. Prior receipts remain usable under the existing query checks. Tests simulate responses and do not certify a running XERJ instance.

### bin/xerj-refresh-docs.py

- Lines 1–30. Keep a bounded set of text documents and skip credential-like values. [git-scm.com](https://git-scm.com/docs/git-ls-tree).
- Lines 31–46. Pass literal path arguments to Git and reject excluded path components. [git-scm.com](https://git-scm.com/docs/git-ls-tree).
- Lines 47–68. Read only regular committed blobs and enforce count and byte budgets. [git-scm.com](https://git-scm.com/docs/git-ls-tree).
- Lines 69–84. Close loopback connections and require a bounded JSON object. [docs.python.org](https://docs.python.org/3/library/http.client.html).
- Lines 85–116. Create a missing index and frame the batch as newline-delimited JSON. [www.elastic.co](https://www.elastic.co/docs/api/doc/elasticsearch/operation/operation-bulk).
- Lines 117–140. Verify ordered index actions, IDs, index names, integer statuses and final count. [github.com](https://github.com/xerj-org/xerj/blob/4206aa77642eb823dd0dcada40050191ffd403b6/engine/crates/xerj-api/src/es_compat.rs#L26582-L26600).
- Lines 141–152. Flush and replace the private receipt from its own directory. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 153–186. Bind the generation to workspace, document content, revision and approved paths. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 187–205. Check HEAD again before publishing and return failure on controlled errors. [docs.python.org](https://docs.python.org/3/library/os.html).

### control-plane/tests/test_xerj_refresh_docs.py

- Lines 1–30. Test document filtering and committed blob extraction with deterministic responses. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 31–41. Cover credential rejection and short batches. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 42–48. Verify receipt contents and private permissions in a disposable directory. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 49–74. Reject reordered and duplicate responses, failed actions and noninteger counts. [www.elastic.co](https://www.elastic.co/docs/api/doc/elasticsearch/operation/operation-bulk).
- Lines 75–95. Compare generation names across changed content and workspaces. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 96–111. Preserve an existing receipt across a failed batch in the CLI. [Python](https://docs.python.org/3/library/unittest.mock.html).
