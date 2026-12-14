# Bounded workflow evidence

Use the existing one-request-at-a-time stdio client. Keep private state per call and a bounded reader independent of the smaller serialized excerpt budget. Distinguish command and evidence deadlines from shutdown grace. Retain the pinned protocol and current fallback publisher. Use temporary workspaces and an offline server fixture.

## Section research

### bin/workflow_context.py

- Lines 1–22. Distinguish the local 1 MiB frame limit from the shared 4096-byte serialized excerpt cap. [streams](https://docs.python.org/3/library/asyncio-stream.html) [json](https://docs.python.org/3/library/json.html)
- Lines 23–30. Anchor package noise classifiers at the start of each stripped line. [re](https://docs.python.org/3/library/re.html)
- Lines 31–47. Preserve the child exit status, isolate the session and reap its process group after capture. [capture](https://docs.python.org/3/library/subprocess.html) [group](https://docs.python.org/3/library/os.html)
- Lines 48–58. Reject shared or symlinked state roots and remove temporary session state on exit. [path](https://docs.python.org/3/library/pathlib.html) [temp](https://docs.python.org/3/library/tempfile.html)
- Lines 59–73. Run Node with a private data directory and bounded subprocess streams. [proc](https://docs.python.org/3/library/asyncio-subprocess.html)
- Lines 74–81. Send one UTF-8 JSON object per line and wait for flow control. [stdio](https://modelcontextprotocol.io/specification/2025-03-26/basic/transports) [streams](https://docs.python.org/3/library/asyncio-stream.html)
- Lines 82–93. Distinguish notifications and server pings while a request is pending. [rpc](https://www.jsonrpc.org/specification) [ping](https://modelcontextprotocol.io/specification/2025-03-26/basic/utilities/ping)
- Lines 94–116. Require the pending integer ID and a successful result. Extract only typed text blocks. [rpc](https://www.jsonrpc.org/specification) [tools](https://modelcontextprotocol.io/specification/2025-03-26/server/tools)
- Lines 117–134. Verify the requested version and advertised tools before acknowledging initialization. [base](https://modelcontextprotocol.io/specification/2025-03-26/basic/lifecycle) [tools](https://modelcontextprotocol.io/specification/2025-03-26/server/tools)
- Lines 135–144. Keep the local readable-source check for URL indexing and extract the returned source handle. [tools](https://modelcontextprotocol.io/specification/2025-03-26/server/tools) [re](https://docs.python.org/3/library/re.html)
- Lines 145–160. Keep a separate scoped search per query and preserve text order. [tools](https://modelcontextprotocol.io/specification/2025-03-26/server/tools)
- Lines 161–173. Close stdin, allow two seconds for graceful exit, then terminate remaining workers and drain stdout. The grace period is separate from the outer deadline. [base](https://modelcontextprotocol.io/specification/2025-03-26/basic/lifecycle) [proc](https://docs.python.org/3/library/asyncio-subprocess.html) [timeout](https://docs.python.org/3/library/asyncio-task.html)
- Lines 174–189. Binary search over character boundaries measures escaped JSON content without counting the outer quotes. [json](https://docs.python.org/3/library/json.html) [utf8](https://www.rfc-editor.org/rfc/rfc8259.html)
- Lines 190–202. Prefer the literal query in the body over the query header when truncating. [re](https://docs.python.org/3/library/re.html) [json](https://docs.python.org/3/library/json.html)
- Lines 203–221. Keep notices on stderr and run the existing fallback publisher with a bounded wait. [capture](https://docs.python.org/3/library/subprocess.html)
- Lines 222–234. Report truncation across all slices with the shared byte allowance. [json](https://docs.python.org/3/library/json.html)
- Lines 235–267. Require nonblank evidence and allocate an equal share per requested web query. [timeout](https://docs.python.org/3/library/asyncio-task.html) [json](https://docs.python.org/3/library/json.html)
- Lines 268–302. Return unavailable without an explicit capture. Otherwise read only a bounded tail and retain the deadline notice. [io](https://docs.python.org/3/library/io.html) [timeout](https://docs.python.org/3/library/asyncio-task.html)
- Lines 303–322. Count each matching log line once and avoid treating chunk continuations as fresh entries. [counter](https://docs.python.org/3/library/collections.html) [io](https://docs.python.org/3/library/io.html)
- Lines 323–338. Keep raw logs intact while filtering a temporary copy. Preserve summary-only results. [temp](https://docs.python.org/3/library/tempfile.html) [path](https://docs.python.org/3/library/pathlib.html)
- Lines 339–377. Set artifact-relative working directory and share output across searches. [proc](https://docs.python.org/3/library/asyncio-subprocess.html) [json](https://docs.python.org/3/library/json.html)
- Lines 378–399. Bound fallback reads in bytes and remeasure escaped output before publishing. [io](https://docs.python.org/3/library/io.html) [json](https://docs.python.org/3/library/json.html)
- Lines 400–414. Recognize candidate unified patches and count hunk markers at line boundaries. [paths](https://git-scm.com/docs/diff-format) [io](https://docs.python.org/3/library/io.html)
- Lines 415–448. Let Git calculate totals without applying changes. Parse NUL-delimited paths and keep a twelve-row preview. [diff](https://git-scm.com/docs/git-apply) [paths](https://git-scm.com/docs/diff-format)
- Lines 449–467. Resolve frames from the declared workspace, excluding external and dependency paths. [path](https://docs.python.org/3/library/pathlib.html)
- Lines 468–482. Skip long lines to completion and retain the deepest eligible traceback frame. [io](https://docs.python.org/3/library/io.html) [trace](https://docs.python.org/3/library/traceback.html)
- Lines 483–495. For deletions use the original file and hunk line. Otherwise keep the new location. [paths](https://git-scm.com/docs/diff-format)
- Lines 496–513. Stop at the first failing test and capture its bounded message or traceback. [tap](https://testanything.org/tap-version-13-specification.html) [trace](https://docs.python.org/3/library/traceback.html)
- Lines 514–523. Preserve bounded diagnostic fields and qualify file locations against the workspace. [tap](https://testanything.org/tap-version-13-specification.html) [path](https://docs.python.org/3/library/pathlib.html)

### tests/test_workflow_context.py

- Lines 1–15. Load the exact implementation directly for offline regression checks. [testing](https://docs.python.org/3/library/unittest.html)
- Lines 16–30. Simulate an MCP server with a versioned handshake and ping response checks. [base](https://modelcontextprotocol.io/specification/2025-03-26/basic/lifecycle) [ping](https://modelcontextprotocol.io/specification/2025-03-26/basic/utilities/ping)
- Lines 31–52. Inject bad envelopes, oversized responses, interleaved notifications and delayed exit over stdio. [stdio](https://modelcontextprotocol.io/specification/2025-03-26/basic/transports) [rpc](https://www.jsonrpc.org/specification)
- Lines 53–71. Use a fresh temporary workspace and check that each private state directory is empty after inspection. [temp](https://docs.python.org/3/library/tempfile.html) [testing](https://docs.python.org/3/library/unittest.html)
- Lines 72–79. Require fallback to the original artifact for invalid or unsupported messages. [rpc](https://www.jsonrpc.org/specification) [tools](https://modelcontextprotocol.io/specification/2025-03-26/server/tools)
- Lines 80–83. Check that a ping response leaves the pending search intact. [ping](https://modelcontextprotocol.io/specification/2025-03-26/basic/utilities/ping)
- Lines 84–90. Verify a late match in an 80 KB result still fits a 32-byte excerpt. [streams](https://docs.python.org/3/library/asyncio-stream.html) [json](https://docs.python.org/3/library/json.html)
- Lines 91–95. Preserve successful evidence when EOF does not stop the worker. [proc](https://docs.python.org/3/library/asyncio-subprocess.html) [timeout](https://docs.python.org/3/library/asyncio-task.html)
- Lines 96–111. Test workspace-relative traceback attribution with vendor and outside frames. [path](https://docs.python.org/3/library/pathlib.html) [trace](https://docs.python.org/3/library/traceback.html)
- Lines 112–120. Assert the original hunk location for a deletion and support direct test execution. [paths](https://git-scm.com/docs/diff-format) [testing](https://docs.python.org/3/library/unittest.html)
