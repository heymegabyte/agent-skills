# Validate Serena replies before exporting changes

## Decision

Use the same framing and ping behavior as workflow_context.py. Keep the Serena error classifier, since it reports indexing gaps and ignored files. Validate the pinned server's grouped JSON string separately from generic RPC transport.

## Verification

Run the adapter against a temporary fake stdio server and execute the existing offline Python checks. Native language server canaries are outside the fixture run.

## Section research

### bin/serena-task-rename.py

- Lines 1–26. Pin Serena in the offline tool environment. [uv](https://docs.astral.sh/uv/reference/cli/).
- Lines 27–35. Distinguish server availability failures from checked Git failures. [subprocess](https://docs.python.org/3/library/subprocess.html).
- Lines 36–60. Serialize project language and exclusion settings only for explicit scopes. [json](https://docs.python.org/3/library/json.html).
- Lines 61–84. Start the pinned tool offline in its own state directory. [uv](https://docs.astral.sh/uv/reference/cli/).
- Lines 85–97. Separate diagnostics from protocol traffic and close them on spawn failure. [asyncio-subprocess](https://docs.python.org/3/library/asyncio-subprocess.html).
- Lines 98–107. Frame each outgoing request with a newline and drain the pipe. [stdio](https://modelcontextprotocol.io/specification/2025-03-26/basic/transports).
- Lines 108–114. Decode UTF-8 and distinguish notifications from replies. [rpc](https://www.jsonrpc.org/specification).
- Lines 115–119. Respond to peer pings even when both directions use the same identifier. [ping](https://modelcontextprotocol.io/specification/2025-03-26/basic/utilities/ping).
- Lines 120–130. Reject mismatched IDs, errors and result envelopes containing a method. [rpc](https://www.jsonrpc.org/specification).
- Lines 131–142. Send initialization before the first tool request. [stdio](https://modelcontextprotocol.io/specification/2025-03-26/basic/transports).
- Lines 143–149. Read only the diagnostic tail for known indexing failures. [os](https://docs.python.org/3/library/os.html).
- Lines 150–161. Check the error flag and text block types before using evidence. [tools](https://modelcontextprotocol.io/specification/2025-06-18/server/tools).
- Lines 162–170. Recognize ignored files in text errors and reject other tool failures. [tools](https://modelcontextprotocol.io/specification/2025-06-18/server/tools).
- Lines 171–181. Close input before waiting and terminating a stalled worker. [asyncio-subprocess](https://docs.python.org/3/library/asyncio-subprocess.html).
- Lines 182–195. Require literal tracked file paths and reject noncanonical paths. [git-ls-files](https://git-scm.com/docs/git-ls-files).
- Lines 196–208. Bound reference discovery time separately from the response size. [asyncio-task](https://docs.python.org/3/library/asyncio-task.html).
- Lines 209–215. Require the pinned tool's encoded result before parsing group data. [json](https://docs.python.org/3/library/json.html).
- Lines 216–232. Count every occurrence under nonblank path, kind and symbol names. [collections](https://docs.python.org/3/library/collections.html).
- Lines 233–241. Quote and bound diagnostic identifiers. [json](https://docs.python.org/3/library/json.html).
- Lines 242–262. Publish a checked fallback and reserve the temporary failure exit code. [subprocess](https://docs.python.org/3/library/subprocess.html).
- Lines 263–272. Bind graph evidence to this exact checkout. [pathlib](https://docs.python.org/3/library/pathlib.html).
- Lines 273–275. Require a clean source before querying impact. [git-status](https://git-scm.com/docs/git-status).
- Lines 276–293. Separate graph fallback from execution failure. [subprocess](https://docs.python.org/3/library/subprocess.html).
- Lines 294–309. Require matching definitions and exact integer totals in both directions. [stdtypes](https://docs.python.org/3/library/stdtypes.html).
- Lines 310–323. Capture a bounded binary patch without presentation filters. [git-diff](https://git-scm.com/docs/git-diff).
- Lines 324–334. Retain only a diagnostic tail on check failure. [tempfile](https://docs.python.org/3/library/tempfile.html).
- Lines 335–339. Compare the validated patch byte for byte. [git-diff](https://git-scm.com/docs/git-diff).
- Lines 340–346. Strip the overload index and reject equivalent names. [re](https://docs.python.org/3/library/re.html).
- Lines 347–349. Compare filtered base bytes with the working file. [git-cat-file](https://git-scm.com/docs/git-cat-file).
- Lines 350–356. Detect extra tokens even when one sequence ends early. [itertools](https://docs.python.org/3/library/itertools.html).
- Lines 357–365. Bound the declaration and require exactly three fields. [json](https://docs.python.org/3/library/json.html).
- Lines 366–378. Validate the stable identifier, printable statement and owned Markdown path. [re](https://docs.python.org/3/library/re.html).
- Lines 379–382. Encode the relative source link. [urllib.parse](https://docs.python.org/3/library/urllib.parse.html).
- Lines 383–389. Read the bounded invariant document without converting line endings. [pathlib](https://docs.python.org/3/library/pathlib.html).
- Lines 390–398. Preserve matching entries and reject conflicting markers. [stdtypes](https://docs.python.org/3/library/stdtypes.html).
- Lines 399–406. Summarize narrow reports with distinct paths and total occurrences. [collections](https://docs.python.org/3/library/collections.html).
- Lines 407–413. Retain both sides of each changed caller count. [collections](https://docs.python.org/3/library/collections.html).
- Lines 414–432. Require the indexed preview within the retrieval deadline. [asyncio-task](https://docs.python.org/3/library/asyncio-task.html).
- Lines 433–457. Trim fallback previews against their serialized budget. [json](https://docs.python.org/3/library/json.html).
- Lines 458–483. Separate native rename and signature patch modes and collect the final check command. [argparse](https://docs.python.org/3/library/argparse.html).
- Lines 484–496. Reject missing checks, conflicting modes and excessive scope options. [argparse](https://docs.python.org/3/library/argparse.html).
- Lines 497–513. Require a current base and run any required graph preflight. [git-rev-parse](https://git-scm.com/docs/git-rev-parse).
- Lines 514–528. Create a temporary shallow checkout independent of the original object store. [git-clone](https://git-scm.com/docs/git-clone).
- Lines 529–535. Recheck the checkout revision before accepting owned files. [git-rev-parse](https://git-scm.com/docs/git-rev-parse).
- Lines 536–552. Limit native editing time and collect pre-change references for signatures. [asyncio-task](https://docs.python.org/3/library/asyncio-task.html).
- Lines 553–562. Route resolution failures to the existing publisher. [subprocess](https://docs.python.org/3/library/subprocess.html).
- Lines 563–567. Apply bounded signature candidates to both index and checkout. [git-apply](https://git-scm.com/docs/git-apply).
- Lines 568–576. Inspect changed names with NUL delimiters before checking native rename bytes. [git-diff](https://git-scm.com/docs/git-diff).
- Lines 577–584. Check whitespace with the project's CRLF allowance. [git-diff](https://git-scm.com/docs/git-diff).
- Lines 585–593. Query edited references using fresh state and preserve the fallback route. [asyncio-task](https://docs.python.org/3/library/asyncio-task.html).
- Lines 594–598. Reject any reduction in a previous caller count. [collections](https://docs.python.org/3/library/collections.html).
- Lines 599–609. Verify the source is still pinned before returning evidence or patch bytes. [git-rev-parse](https://git-scm.com/docs/git-rev-parse).
- Lines 610–614. Report checked failures on the diagnostic stream. [sys](https://docs.python.org/3/library/sys.html).

### tests/serena-rename.test.mjs

- Lines 1–7. Use the built-in runner and local fixtures. [node-test](https://nodejs.org/api/test.html).
- Lines 8–18. Simulate the initialization and tool request order with flushed messages. [stdio](https://modelcontextprotocol.io/specification/2025-03-26/basic/transports).
- Lines 19–26. Require a matching reply before sending the original call result. [ping](https://modelcontextprotocol.io/specification/2025-03-26/basic/utilities/ping).
- Lines 27–40. Load the real adapter and distinguish expected rejection from an uncaught exception. [runpy](https://docs.python.org/3/library/runpy.html).
- Lines 41–45. Create an isolated executable and register cleanup for every case. [node-fs](https://nodejs.org/api/fs.html).
- Lines 46–55. Bound fixture execution and check both process status and response. [node-child_process](https://nodejs.org/api/child_process.html).
- Lines 56–57. Represent an empty report as structured and text content. [tools](https://modelcontextprotocol.io/specification/2025-06-18/server/tools).
- Lines 58–70. Verify both repeated callers survive the interleaved ping. [collections](https://docs.python.org/3/library/collections.html).
- Lines 71–72. Accept zero references as a distinct successful outcome. [node-assert](https://nodejs.org/api/assert.html).
- Lines 73–77. Exercise invalid envelope, flag and text types. [rpc](https://www.jsonrpc.org/specification).
- Lines 78–88. Check malformed reference encodings and blank identities independently. [node-test](https://nodejs.org/api/test.html).
