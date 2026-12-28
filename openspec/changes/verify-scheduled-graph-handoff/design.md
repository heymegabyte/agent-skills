# Bind the scheduled objective and recovery receipt

- A graph fixture rewrites the prompt during indexing. The durable task digest and gateway message now use the same bounded UTF-8 snapshot captured before indexing.
- The coordinator accepts the fleet's one-hour maximum. Recompute remaining whole seconds against the actual checkpoint expiry after preparation and before RPC. The additional 15 seconds is transport grace only.
- An admission already published when time runs out remains available for reconciliation. No retry is automatic. Retention may follow lease expiry and conveys no execution rights.
- The latest admitted graph checkpoint can produce one retained observation. Verification requires the state digest emitted by retention, current policy, unchanged worktree, unexpired observation and one complete artifact.
- The report itself must still say in_progress. Its digest covers the original bytes. A newer state invalidates an earlier receipt even when the report bytes are unchanged.
- Coordinator paths must name regular files. The final component cannot be a symlink. Parent directories remain host-controlled. Reads stop at the limit plus one byte even if a file grows.
- Scheduled requests and prompts allow 1 MiB each. Direct dispatch requests retain their 32 KiB limit. Completion reports retain the fleet limit of 200,000 bytes.

## Verification

- Seven Node tests cover invalid identity, conflicting index status, deadlines, stale or missing receipts, replay, bad encoding, linked and oversized files, pipes, exact limits, prompt changes and private parser diagnostics.
- The Python fleet tests use fixture SDKs and local Git repositories. They exercise coordinator handoff, retained work, interrupted results, duplicate rejection and bundle checks. No live agent was dispatched.

## Section review

### control-plane/openclaw-fleet/scheduled-graph.mjs

- Lines 1–15. Keep the asynchronous command wrapper and explicit module imports. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 16–21. Validate local model and run identity before constructing names. [docs.openclaw.ai](https://docs.openclaw.ai/gateway/protocol).
- Lines 22–30. Require a finite numeric deadline and sufficient remaining time. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 31–39. Reject tool errors even alongside a success status. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 40–50. Derive the durable task from the exact prompt snapshot and approved inputs. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 51–56. Use the current budget for the repository lease. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 57–70. Forward the same objective into the admitted agent turn. [docs.openclaw.ai](https://docs.openclaw.ai/cli/agent).
- Lines 71–74. Require the matching final run and successful status. [docs.openclaw.ai](https://docs.openclaw.ai/gateway/protocol).
- Lines 75–85. Validate incomplete report content without exposing parser excerpts. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse).
- Lines 86–95. Match the most recent graph context to its repository and checkout. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 96–107. Hash original report bytes and compare state before appending. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 108–118. Retain interruption and bundle uncertainty under a separate observation expiry. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 119–128. Require the receipt digest and latest unexpired completed artifact. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 129–137. Verify policy, worktree and exact evidence digest. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 138–143. Recheck current state and expiry after reading evidence. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 144–152. Keep bundle reconciliation separate from retention and verification. [git-scm.com](https://git-scm.com/docs/git-bundle).
- Lines 153–158. Return failure status with sanitized syntax diagnostics. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/process.html).

### control-plane/openclaw-fleet/graph-dispatch.mjs

- Lines 1–10. Open once without following the final link or waiting on a FIFO. [man7.org](https://man7.org/linux/man-pages/man2/open.2.html).
- Lines 11–24. Check regular file metadata, cap each read and close in finally. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 25–30. Decode prompt bytes strictly and reject whitespace only. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 31–36. Compute remaining whole seconds from admission expiry. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 37–47. Require absolute host files and bounded integer timeout. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 48–53. Keep RPC on the configured loopback origin. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 54–61. Validate encoded prompt size and load the host SDK. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/buffer.html).
- Lines 62–69. Distinguish a prepared admission from a new checkpoint request. [docs.openclaw.ai](https://docs.openclaw.ai/gateway/protocol).
- Lines 70–78. Reserve preparation exclusively and prevent a second admission. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 79–89. Use the prepared checkpoint expiry before publishing. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 90–96. Release the preparation reservation without retrying the published request. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 97–106. Limit the agent timeout and retain the original idempotency key. [docs.openclaw.ai](https://docs.openclaw.ai/gateway/protocol).
- Lines 107–114. Read bounded coordinator JSON as strict UTF-8. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 115–123. Check the returned identity and preserve failure exit status. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/process.html).

### tests/scheduled-graph.test.mjs

- Lines 1–17. Run the real scheduler in isolated fixtures. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 18–36. Capture process status, output and timeout independently. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 37–59. Create a Git worktree and authentic durable checkpoint. [git-scm.com](https://git-scm.com/docs/git-init).
- Lines 60–65. Require explicit rejection without a success payload. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 66–88. Exercise digest mismatch, replay, supersession and incomplete evidence. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 89–102. Reject corrupt UTF-8 and invalid file sources without changing state. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 103–117. Verify admission validation and contradictory tool response handling. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 118–138. Observe the gateway timeout and absence of an expired admission. [docs.openclaw.ai](https://docs.openclaw.ai/gateway/protocol).
- Lines 139–150. Exercise a pipe and an exact-limit regular report. [man7.org](https://man7.org/linux/man-pages/man2/open.2.html).
- Lines 151–175. Mutate the on-disk prompt during a controlled indexing operation. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 176–194. Check gateway content and durable task digest against the original text. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 195–202. Prevent invalid JSON excerpts from appearing in diagnostics. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse).
