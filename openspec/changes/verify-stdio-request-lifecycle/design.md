# Built-in stdio lifecycle

## Decision

Preserve separate legacy sessions and modern per-request negotiation. Track each tool call from admission through final cleanup. A cancellation queued before dispatch prevents handler execution. A handler already in progress can still produce external side effects. Discard its late reply and reserve its ID through settlement.

## Scope and research

The review covers the common dispatcher and offline status probe. The separate provider implementations remain outside this change.

### mcp-servers/paperclip-mcp-stdio-runner.mjs

- Lines 233–244. Distinguish object arguments, union types and required properties. [Objects](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 245–262. Validate array items, finite numbers and integer lower bounds. [Numeric schemas](https://json-schema.org/understanding-json-schema/reference/numeric).
- Lines 263–273. Keep legacy readiness separate from request-scoped version negotiation. [Versioning](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle).
- Lines 274–284. Preserve one JSON message per line and distinguish parse errors. [Line events](https://nodejs.org/api/readline.html).
- Lines 285–296. Ignore malformed notifications before changing session or cancellation state. [Notifications](https://www.jsonrpc.org/specification).
- Lines 297–304. Distinguish string and numeric IDs, optional client information and progress tokens. [Request metadata](https://modelcontextprotocol.io/specification/2026-07-28/schema).
- Lines 305–315. Keep modern response metadata and version errors scoped to this request. [Versioning](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle).
- Lines 316–325. Require valid client identification before the pending handshake. [Initialization](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle).
- Lines 326–331. Reject unissued cursors and validate tool arguments before invoking the handler. [Pagination](https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/pagination) and [tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools).
- Lines 332–338. Reserve the typed ID before yielding for queued cancellation. [Cancellation](https://modelcontextprotocol.io/specification/2026-07-28/basic/utilities/cancellation).
- Lines 339–350. Discard cancelled successes and exceptions, then release the active ID. [Late responses](https://modelcontextprotocol.io/specification/2025-11-25/basic/utilities/cancellation).
- Lines 351–360. Preserve explicit unverified results for unavailable service probes. [Tool errors](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

### tests/stdio-request-lifecycle.test.mjs

- Lines 1–17. Build real request frames with optional client identity. [Schema](https://modelcontextprotocol.io/specification/2026-07-28/schema).
- Lines 18–29. Use an isolated temporary directory, explicit subprocess timeout and teardown. [Child process](https://nodejs.org/api/child_process.html).
- Lines 30–42. Confirm malformed notifications leave the handshake pending. [Lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle).
- Lines 43–55. Check malformed client data, valid zero tokens and unsolicited list cursors. [Metadata](https://modelcontextprotocol.io/specification/2026-07-28/schema) and [pagination](https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/pagination).
- Lines 56–65. Distinguish numeric zero from a string and ignore invalid cancellation reasons. [Cancellation](https://modelcontextprotocol.io/specification/2026-07-28/basic/utilities/cancellation).
- Lines 66–86. Substitute a controlled handler in a temporary runner copy and signal when both requests start. [Test cleanup](https://nodejs.org/api/test.html).
- Lines 87–101. Deliver cancellation in a second chunk and capture both streams through process closure. [Child events](https://nodejs.org/api/child_process.html).
- Lines 102–112. Fail if queued work runs or if either late result reaches the client. Check the surviving ping. [Request correlation](https://www.jsonrpc.org/specification).
