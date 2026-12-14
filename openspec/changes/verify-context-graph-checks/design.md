## Decision

Validate response identity before evaluating query data.

The original line reader accepted a missing reply. The new controls exercise the same reader as the pinned query and damaged-store checks. A separate local stdio run uses an absent indexer. It establishes protocol behavior only.

## Section research

### tests/context-graph-live.test.ts

- Lines 1–14. Keep Node's native runner and direct imports of the checkpoint, dispatch and worktree code. [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [child](https://nodejs.org/api/child_process.html).
- Lines 15–29. Count newline-delimited responses, require a result object, exclude RPC errors and resolve replies by ID. [rpc](https://www.jsonrpc.org/specification), [stdio](https://modelcontextprotocol.io/specification/2025-03-26/basic/transports), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 30–41. Exercise missing, duplicate, extra and mistyped IDs, invalid envelopes and reversed valid replies. [rpc](https://www.jsonrpc.org/specification), [assert](https://nodejs.org/api/assert.html).
- Lines 42–55. Negotiate the fixture protocol, send a notification and follow an unsupported query with a string-ID ping. [lifecycle](https://modelcontextprotocol.io/specification/2025-03-26/basic/lifecycle), [rpc](https://www.jsonrpc.org/specification), [tools](https://modelcontextprotocol.io/specification/2025-06-18/server/tools).
- Lines 56–62. Launch the actual handler with a temporary home, absent index and bounded subprocess lifetime. [child](https://nodejs.org/api/child_process.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 63–77. Require four replies, inspect the discovery schema, distinguish invalid parameters from a tool result and verify recovery. [rpc](https://www.jsonrpc.org/specification), [tools](https://modelcontextprotocol.io/specification/2025-06-18/server/tools).
- Lines 78–85. Retain the pinned indexer gate for full integration. Run both independent protocol checks without that binary. [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [cbm](https://github.com/DeusData/codebase-memory-mcp).
- Lines 86–93. Use an absolute executable and a short private fixture root with cleanup on failure. [path](https://nodejs.org/api/path.html), [net](https://nodejs.org/api/net.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 94–107. Build a call chain and decision branches so trace depth and source complexity can be checked independently. [cbm](https://github.com/DeusData/codebase-memory-mcp), [types](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 108–119. Make the selected test fail intentionally and supply a Python caller to verify shared renames. [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [assert](https://nodejs.org/api/assert.html).
- Lines 120–124. Provide a passing broader script and exclude the fallback journal from worktree evidence. [npm](https://docs.npmjs.com/cli/v11/commands/npm-run/), [diff](https://git-scm.com/docs/git-diff).
- Lines 125–139. Include exact and near matches across documentation, infrastructure and contracts for later reference assertions. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [search](https://github.com/BurntSushi/ripgrep/blob/master/GUIDE.md).
- Lines 140–148. Give subprocesses fixture-local home and cache paths, text output and a bounded wait. [child](https://nodejs.org/api/child_process.html), [config](https://git-scm.com/docs/git-config).
- Lines 149–152. Pass the fixture environment to Git writes to avoid inheriting a caller's index, worktree or user settings. [hooks](https://git-scm.com/docs/githooks), [init](https://git-scm.com/docs/git-init), [commit](https://git-scm.com/docs/git-commit).
- Lines 153–166. Check the binary version, index status and coverage generation before binding a symbol query. [cbm](https://github.com/DeusData/codebase-memory-mcp), [child](https://nodejs.org/api/child_process.html).
- Lines 167–181. Record dispatch and writer lease in a private fixture state directory before checkpoint preparation. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 182–192. Pin task identity, policy, attempt and expiry. Reject an attempt that differs from the active dispatch. [assert](https://nodejs.org/api/assert.html), [cbm](https://github.com/DeusData/codebase-memory-mcp).
- Lines 193–207. Use a unique run and local SDK stub to compare prompt and dispatch identity without a gateway. [crypto](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 208–220. Reuse the same admission and require the second invocation to leave state unchanged. [assert](https://nodejs.org/api/assert.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 221–237. Bound worker execution and keep optional namespace mounts scoped to the fixture and tool inputs. [sandbox](https://github.com/containers/bubblewrap), [child](https://nodejs.org/api/child_process.html).
- Lines 238–252. Compare binding output to the canonical worktree and checkpoint before running downstream checks. [path](https://nodejs.org/api/path.html), [assert](https://nodejs.org/api/assert.html).
- Lines 253–268. Exercise the optional rename path with stale evidence first and require a graph-specific fallback. [child](https://nodejs.org/api/child_process.html), [python](https://docs.python.org/3/library/os.html).
- Lines 269–284. Supply provisioned runtime paths to the optional offline launcher and verify the original checkout remains intact. [uv](https://docs.astral.sh/uv/concepts/cache/), [python](https://docs.python.org/3/library/os.html).
- Lines 285–298. Check current symbol output before requesting references, tests and literal evidence for impact analysis. [cbm](https://github.com/DeusData/codebase-memory-mcp), [search](https://github.com/BurntSushi/ripgrep/blob/master/GUIDE.md).
- Lines 299–312. Check fan-in and completeness and only require decision counts with the optional compiler configured. [cbm](https://github.com/DeusData/codebase-memory-mcp), [types](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 313–324. Look up the terminal by named columns and verify the second hop and diagnostic depth. [cbm](https://github.com/DeusData/codebase-memory-mcp), [assert](https://nodejs.org/api/assert.html).
- Lines 325–329. Assert exact literal counts and locations without exposing unrelated configuration values. [assert](https://nodejs.org/api/assert.html), [search](https://github.com/BurntSushi/ripgrep/blob/master/GUIDE.md).
- Lines 330–339. Check dependency order separately from the terminal outside the selected group. [cbm](https://github.com/DeusData/codebase-memory-mcp), [assert](https://nodejs.org/api/assert.html).
- Lines 340–350. Compare ordered reference locations and the selected direct test against the fixture, excluding near matches. [search](https://github.com/BurntSushi/ripgrep/blob/master/GUIDE.md), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 351–364. Require the targeted failure to survive a successful broader run and inspect both logs before cleanup. [npm](https://docs.npmjs.com/cli/v11/commands/npm-run/), [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 365–381. Retain the earlier negotiated protocol, initialized notification and normal and excessive depth requests. [lifecycle](https://modelcontextprotocol.io/specification/2025-03-26/basic/lifecycle), [tools](https://modelcontextprotocol.io/specification/2025-06-18/server/tools).
- Lines 382–391. Frame requests as newline-delimited JSON and bound the optional broker readiness loop. [stdio](https://modelcontextprotocol.io/specification/2025-03-26/basic/transports), [timers](https://nodejs.org/api/timers.html), [net](https://nodejs.org/api/net.html).
- Lines 392–407. Validate the same request IDs on the socket bridge and direct stdio paths, including optional trace calls. [sandbox](https://github.com/containers/bubblewrap), [stdio](https://modelcontextprotocol.io/specification/2025-03-26/basic/transports), [rpc](https://www.jsonrpc.org/specification).
- Lines 408–418. Verify discovery, the default trace boundary and an error result without graph data. [tools](https://modelcontextprotocol.io/specification/2025-06-18/server/tools), [assert](https://nodejs.org/api/assert.html).
- Lines 419–429. Distinguish a mismatched checkpoint from a modified working file and require empty query output on failure. [diff](https://git-scm.com/docs/git-diff), [assert](https://nodejs.org/api/assert.html).
- Lines 430–437. Check stale evidence rejection through binding, MCP and direct query paths. [tools](https://modelcontextprotocol.io/specification/2025-06-18/server/tools), [cbm](https://github.com/DeusData/codebase-memory-mcp).
- Lines 438–444. Compare the fallback route and its journal event for the modified checkout. [json](https://www.rfc-editor.org/rfc/rfc8259), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 445–459. Commit the replacement in the fixture and require a new generation, rejection of old coverage and current names only. [commit](https://git-scm.com/docs/git-commit), [cbm](https://github.com/DeusData/codebase-memory-mcp).
- Lines 460–475. Use a separate empty store and verify the missing-index notice and exit status. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [child](https://nodejs.org/api/child_process.html).
- Lines 476–486. Create an invalid SQLite file in that store and send a tool request through the real handler. [sqlite](https://www.sqlite.org/fileformat.html), [stdio](https://modelcontextprotocol.io/specification/2025-03-26/basic/transports).
- Lines 487–495. Match the corrupt-index reply by ID, check journal order, confirm text search works and preserve the damaged file. [rpc](https://www.jsonrpc.org/specification), [search](https://github.com/BurntSushi/ripgrep/blob/master/GUIDE.md), [sqlite](https://www.sqlite.org/fileformat.html).
