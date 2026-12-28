## Why

Four verified disposable Codex runner attempts left Codebase Memory project records after their worktrees were removed. The host confirmed the exact project IDs and now-missing fixture paths before removing those indexes. Repeated canaries can accumulate stale graph state despite successful checkout cleanup.

## Scope and priority

Medium-priority lifecycle hardening for disposable scheduled canaries. Bind cleanup to the coordinator-issued run ID and exact fixture checkout. Preserve retained production worktree and checkpoint evidence. Run cleanup only after the worker is terminal and the fixture path identity matches. Depend on the pinned Codebase Memory project deletion and list contracts.

## Acceptance

A passing and failed synthetic attempt remove only their own verified disposable graphs. A live attempt, mismatched root, and retained production checkpoint survive the cleanup. A retry after a successful cleanup converges without an error. The receipt records cleanup outcome without exposing checkout data.

The pinned upstream README documents the project-scoped deletion tool. A live Ubuntu probe confirmed the installed 0.12.1 CLI takes the exact project name as a required flag. [Pinned Codebase Memory indexing tools](https://github.com/DeusData/codebase-memory-mcp/blob/a7158ac2f48ca646b4527341b76f930f2aeff87e/README.md#indexing).
