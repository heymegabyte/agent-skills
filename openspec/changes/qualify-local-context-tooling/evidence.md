# Local release qualification

Darwin arm64 canary used disposable homes and synthetic files. It opened each released server over stdio, initialized MCP and enumerated the actual tools. No host MCP registration was added.

| Tool | Verified download | Observed result |
| --- | --- | --- |
| Codebase Memory v0.12.1 (MIT) | `codebase-memory-mcp-darwin-arm64.tar.gz`, SHA-256 `9bfcbe38414b47969a3e1d1c1999f5357409387c86fa3d24221b5458267660d2` | Handshake reported 0.12.1. Fast indexing returned one project bound to the fixture root. Bounded graph search returned the expected functions from TypeScript, JavaScript, and Bash with no truncation. Coverage returned matching generation and best-effort metadata for all three paths. |
| Context Mode v2.2.4 (Elastic License 2.0) | `context-mode.tar.gz`, SHA-256 `4f77b4f6b398db605ef9dbca3257a225ea336c079f2e04e7f671fbe363696609` | Package and CLI reported 2.2.4. The stdio handshake reported `dev`, so use the verified artifact digest and CLI version for release identity. `ctx_index` indexed a 1,000-line fixture and `ctx_search` recovered the planted Unicode diagnostic in session scope. |

Digests matched the GitHub release API metadata. Context Mode's package requires Node >=24.15.0. The canary ran with Node 26.13.1. The upstream Codex plugin manifest declares default tool approval. Host activation requires verifying that native integration preserves existing approval decisions, including for local subprocess execution.

The observed CBM schema supports explicit project selection, coverage pagination, and bounded graph search. Context Mode exposes `ctx_execute`, `ctx_batch`, `ctx_index`, `ctx_search`, `ctx_resume`, `ctx_stats`, and `ctx_doctor`. Coverage here is limited to a synthetic three-file graph and same-session retrieval. Wrong-worktree rejection, real compaction, native hook interaction, rollback and combined execution are open.

## Linked worktree and stale file probe

Two linked worktrees shared the same Git commit. The detached worktree replaced the TypeScript function with `linkedMarker`. With automatic project names, the server listed distinct identities and roots. With explicitly named projects, bounded searches returned only `contextMarker` for the main fixture and only `linkedMarker` for the linked fixture.

After replacing the main fixture's function with `staleMarker`, `check_index_coverage` reported `metadata_changed` and recommended `read_source_and_reindex`. A subsequent graph search still returned `contextMarker`. Treat the coverage freshness field independently of the simultaneously returned `no_recorded_issue` status. A matching commit alone also misses dirty edits in a linked worktree.

In the original fixture, `trace_path` returned one inbound caller from the JavaScript file for the TypeScript function, with LSP as its reported resolution strategy. These results establish upstream behavior. They do not exercise a fleet-side guard or provider-backed session.
