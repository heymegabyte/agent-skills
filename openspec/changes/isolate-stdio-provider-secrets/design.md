# Isolate stdio providers and verify Gmail results

## Operator changes

- Configure the approved Gmail proxy credential as `GMAIL_MCP_OAUTH_TOKEN` in the invoking environment. The runner also accepts a private single-link file of that name in the fleet secrets directory.
- The connector no longer searches unrelated account files, keychains or ambient Claude Code tokens. Unrecognized proxy destinations fail before dispatch.
- Run `node bin/gmail-mcp-inbox-triage.ts --preview` for up to 50 thread IDs and their history revisions. Review the messages in Gmail. The preview neither prints message text nor treats keywords as approval.
- A reviewed selection requires `--apply archive THREAD_ID HISTORY_ID` or `--apply trash THREAD_ID HISTORY_ID`. Each invocation selects one thread. Archive preserves unread state.
- Recheck the mailbox after any error. The revision check and mutation are separate operations, so a concurrent update remains possible. The final read checks all prior messages and labels relevant to the selected action.
- The lower-level runner still exposes explicit Gmail tools. The review procedure belongs to the inbox CLI. The local executor retains host privileges and must only receive trusted code.

## Evidence and limits

- The original runner loaded unrelated secrets, accepted an unrelated OAuth token and reported unsupported sessions as completed. The original CLI performed mailbox operations even when imported.
- The runner scopes fleet file loading. Parent-supplied environment variables remain visible to the runner itself. Use a dedicated environment for each service.
- Session resumption now returns an error. Skills use the canonical catalog parser and require Python with PyYAML. A mock driver verifies termination and credential visibility.
- Confidence is 0.93 for the offline contracts. The 89 focused tests include subprocesses, synthetic mail, byte-fragmented events and negative controls. No live account, service delivery or mailbox mutation was tested.
- The connector expects correlated JSON-RPC, text or structured MCP results and Gmail thread fields. Provider-specific deviations require qualification before live use.

## Section review

### bin/gmail-mcp-inbox-triage.ts

- Lines 1–8. Gate execution on the CLI entrypoint and document the read-only default. [nodejs.org](https://nodejs.org/api/esm.html).
- Lines 9–14. Treat thread identifiers and history revisions as opaque strings. [developers.google.com](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.threads).
- Lines 15–22. Narrow the tool payload before inspecting fields. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 23–36. Bound the preview to a single page and identify further pages without printing a cursor. [developers.google.com](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.threads/list).
- Lines 37–51. Require the requested thread identity, a revision and a complete message label set. [developers.google.com](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.threads/get).
- Lines 52–61. Reject stale, drafted, trashed and non-inbox selections before changing labels. [developers.google.com](https://developers.google.com/workspace/gmail/api/guides/labels).
- Lines 62–63. Remove only the inbox label when archiving. [developers.google.com](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.threads/modify).
- Lines 64–75. Check the selected operation against a fresh thread read and the original message IDs. [developers.google.com](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.threads/trash).
- Lines 76–81. Avoid printing snippets, tokens, remote diagnostics or exception payloads. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).

### bin/lib/gmail-mcp.ts

- Lines 1–10. Keep the bearer destination fixed and bound the bytes available to the response decoder. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc6750).
- Lines 11–15. Support text content and structured objects for the connector. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 16–30. Reject mismatched IDs and distinguish tool failures from RPC failures. [www.jsonrpc.org](https://www.jsonrpc.org/specification).
- Lines 31–39. Check status and response type before reading the stream. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok).
- Lines 40–49. Consume the byte budget before decoding each chunk. [nodejs.org](https://nodejs.org/api/webstreams.html).
- Lines 50–66. Join event data lines and distinguish notifications from the requested result. [html.spec.whatwg.org](https://html.spec.whatwg.org/multipage/server-sent-events.html).
- Lines 67–71. Cancel further reads and release the reader when the matching event arrives. [nodejs.org](https://nodejs.org/api/webstreams.html).
- Lines 72–79. Use a connector-specific token without selecting a different local account. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9700).
- Lines 80–90. Reject redirects and apply a request deadline with independent session and call identifiers. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Request/redirect).
- Lines 91–96. Return a fixed error on uncertain outcomes without a second request. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).

### tests/stdio-provider-isolation.test.mjs

- Lines 1–16. Exercise one request per process over the real stdio transport. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 17–28. Keep credentials, mock transport and request logs inside a temporary home. [nodejs.org](https://nodejs.org/api/os.html).
- Lines 29–51. Simulate correlated and malformed RPC responses without remote services. [www.jsonrpc.org](https://www.jsonrpc.org/specification).
- Lines 52–71. Capture child output and verify that private diagnostics remain absent. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 72–90. Verify permission, hard link and symbolic link rejection. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 91–100. Require explicit connector authorization and refuse destination changes before fetch. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9700).
- Lines 101–113. Exercise successful text, SSE, oversized responses and error envelopes. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 114–125. Import without executing or printing mail contents and preview a single page. [nodejs.org](https://nodejs.org/api/esm.html).
- Lines 126–136. Confirm a single mutation between independent reads and preserve unread labels. [developers.google.com](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.threads/modify).
- Lines 137–152. Reject stale or unsafe revisions and do not retry after uncertain responses. [developers.google.com](https://developers.google.com/workspace/gmail/api/guides/handle-errors).
- Lines 153–166. Check environment isolation, truthful session failures and catalog discovery. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 167–188. Check signal forwarding and credential isolation with a disposable driver. [nodejs.org](https://nodejs.org/api/process.html).
- Lines 189–216. Fragment a multibyte SSE event into individual bytes and verify stream cancellation. [html.spec.whatwg.org](https://html.spec.whatwg.org/multipage/server-sent-events.html).

### mcp-servers/paperclip-mcp-stdio-runner.mjs

- Lines 109–119. Check the caller-owned directory chain before opening a named credential. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 120–134. Check the descriptor and decode bounded private regular files with strict UTF-8. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 135–145. Keep the ordered hardened provider aliases. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 146–159. Limit fleet file reads to names used by the chosen adapter. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 160–173. Give explicit provider credentials precedence over file-backed aliases. [nodejs.org](https://nodejs.org/api/process.html).
- Lines 181–194. Pass the driver a narrow set of desktop runtime variables. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 195–212. Forward termination signals with a bounded grace period and wait for close. [nodejs.org](https://nodejs.org/api/process.html).
- Lines 969–985. Tell operators that code runs with host privileges. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 986–1011. Keep discovery truthful about session limitations and available skills. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 1012–1026. Avoid shell expansion, clear the snippet environment and reject unknown sessions. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 1027–1039. Use the canonical checkout catalog instead of an assumed host index. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 1164–1181. Expose inbox search through the existing connector tools. [developers.google.com](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.threads/list).
- Lines 1182–1193. Request an identified thread. [developers.google.com](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.threads/get).
- Lines 1194–1210. Preserve message format choices. [developers.google.com](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages).
- Lines 1211–1222. Keep trash distinct from a read-only lookup. [developers.google.com](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.threads/trash).
- Lines 1223–1238. Require thread and label identifiers for label removal. [developers.google.com](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.threads/modify).
- Lines 1239–1245. Delegate requests to the same explicit transport used by the inbox command. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/basic/security_best_practices).
