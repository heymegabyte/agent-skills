# Bounded Codex app server probe

Keep one request in flight. Retain unread bytes between frames, apply a single deadline per call and reject malformed responses. Use an offline pipe fixture with no real CLI. Preserve the disposable profile, positive checks and explicit denial probe.

## Section research

Ranges refer to the original control-plane/context-codex-canary.py.

- Lines 1–20. Keep strict artifact resolution and bounded executable discovery per [Python subprocess](https://docs.python.org/3/library/subprocess.html).
- Lines 21–39. Keep [temporary profile isolation](https://docs.python.org/3/library/tempfile.html) and exact [Codex tool allowlists](https://developers.openai.com/codex/mcp/).
- Lines 40–56. [Readiness](https://docs.python.org/3/library/select.html) only guarantees some data. Use [bounded reads](https://docs.python.org/3/library/os.html#os.read), a [monotonic deadline](https://docs.python.org/3/library/time.html#time.monotonic) and exact [response IDs](https://www.jsonrpc.org/specification).
- Lines 57–65. Keep the [initialize handshake and ephemeral thread](https://developers.openai.com/codex/app-server/). Reject duplicate or incomplete server inventories.
- Lines 66–76. Validate the [tool response](https://github.com/openai/codex/blob/main/codex-rs/app-server-protocol/src/protocol/v2/mcp.rs) and require the marker in a text block. [Optimized Python](https://docs.python.org/3/reference/simple_stmts.html#the-assert-statement) removes assert statements.
- Lines 77–83. Require the [RPC error](https://www.jsonrpc.org/specification) to report disabled execution. Avoid logging provider payloads.
- Lines 84–93. Bound [shutdown and reaping](https://docs.python.org/3/library/subprocess.html#subprocess.Popen.wait) even for a broken input pipe.
