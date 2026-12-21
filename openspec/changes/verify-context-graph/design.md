# Shared graph request validation

Use one lexical path check for observation, refresh and queries. Preserve deduplication, the 128-path limit and worktree checks. This validation does not resolve symlink targets. Require an explicit baseline before refresh. Only a boolean error flag permits a known missing or corrupt index fallback.

## Section research

Ranges refer to the original files.

### bin/context-graph.ts

- Lines 1–32. Keep the typed tool list and exact fallback messages. Require a boolean error flag per the [MCP tool result schema](https://modelcontextprotocol.io/specification/2025-06-18/server/tools).
- Lines 33–60. Keep shell-free execution, timeouts and output limits. Validate rejected stdout before classifying failures per [Node child processes](https://nodejs.org/api/child_process.html).
- Lines 61–86. Keep canonical root comparison and complete generation coverage per [Node filesystem semantics](https://nodejs.org/api/fs.html).
- Lines 87–105. Reject non-array input, non-string entries, drive-prefixed and rooted paths, parent segments and null bytes explicitly. [Node path](https://nodejs.org/api/path.html) documents the limits of absolute path detection.
- Lines 106–139. Reject a blank baseline before refresh. Preserve the existing worktree and generation checks around indexing. See [Git worktrees](https://git-scm.com/docs/git-worktree).
- Lines 140–181. Route queries through the same path guard and keep the trace bounds and coverage recheck. See [Node path](https://nodejs.org/api/path.html).

### tests/context-graph.test.ts

- Lines 1–25. Preserve the cyclic graph and incomplete trace controls using [strict assertions](https://nodejs.org/api/assert.html).
- Lines 26–53. Keep the isolated checkout and scoped callback fixture with [test cleanup](https://nodejs.org/api/test.html).
- Lines 54–73. Extend the existing rejection and call-count checks to catch dispatch before validation using [asynchronous assertions](https://nodejs.org/api/assert.html).
