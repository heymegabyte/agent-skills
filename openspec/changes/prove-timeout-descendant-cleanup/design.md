# Observe a child across cancellation

- Both original tests passed in a temporary copy with child launch removed. Parent startup and absence of a delayed write cannot establish that a descendant ran.
- A child acquires an exclusive file lock before marking readiness. A separate file descriptor must acquire that lock within one second after the timeout handler returns.
- The child exits after ten seconds if cleanup fails. This POSIX fixture tests release of the child resource within the expected execution window. It cannot establish cleanup of unrelated processes.
- Both tests failed for missing readiness with launch removed. Both also failed for a retained lock when the Python and Node parents started children in separate sessions.
- The unmodified runtime passed all 16 tests with the installed Context Mode 2.2.4 server and the RFC 9110 HTML source. No tests skipped in this suite.

## Section review

### control-plane/tests/test_context_evidence.py

- Lines 1–19. Keep environment-dependent canaries explicit and import the POSIX lock API. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 20–24. Register temporary workspace cleanup before each test. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 25–58. Check exit seven alongside bounded output and a matching fallback receipt. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 59–68. Only the lock holder creates the readiness marker. [docs.python.org](https://docs.python.org/3/library/fcntl.html).
- Lines 69–81. Bound nonblocking acquisition retries with a monotonic clock. [docs.python.org](https://docs.python.org/3/library/time.html).
- Lines 82–116. Verify command timeout status, child release and private state cleanup. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 117–140. Exercise a resolved symlink beyond the workspace. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 141–165. Reject invalid inputs before network work because URL parsing alone does not validate them. [docs.python.org](https://docs.python.org/3/library/urllib.parse.html).
- Lines 166–197. Isolate an explicitly captured copy and compare its receipt with the fallback banner. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 198–225. Exercise both named HTTP sections and verify the combined excerpt limit. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 226–251. Start the probe in the Node server process group and verify release after cancellation. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 252–273. Bound both searches and reject stale index contents across sessions. [docs.python.org](https://docs.python.org/3/library/asyncio-task.html).
- Lines 274–285. Force a shared directory mode before checking prelaunch rejection. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 286–318. Match the deadline message across structured notices, stderr and journal. [docs.python.org](https://docs.python.org/3/library/asyncio-task.html).
- Lines 319–395. Check direct search and a noisy test run with a successful targeted receipt. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 396–433. Measure encoded excerpts including quotes, escapes and non-ASCII characters. [Strict pairing](https://docs.python.org/3/library/functions.html#zip) detects unequal result counts. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 434–479. Separate deprecation chatter from the dependency error and retain explicit expansion. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/using-npm/logging/).
- Lines 480–502. Require a summary without invoking the server for the pip-only fixture. [pip.pypa.io](https://pip.pypa.io/en/stable/topics/caching/).
- Lines 503–541. Keep the first failed assertion and its location when more failures follow. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 542–571. Retain the inner Python failure location. [docs.python.org](https://docs.python.org/3/library/traceback.html).
- Lines 572–620. Compare compact and expanded forms of the first patch hunk. [git-scm.com](https://git-scm.com/docs/diff-format).
- Lines 621–662. Generate a real binary change, rename, deletion and additions to exercise capped totals. [git-scm.com](https://git-scm.com/docs/git-diff).
