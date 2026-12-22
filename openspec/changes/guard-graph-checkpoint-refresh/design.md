## Evidence

Two disposable fixtures reached index_repository with expired or revoked authority. The [MCP tool specification](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) distinguishes tool invocation from its result. Guarding only the returned result leaves earlier effects unchecked.

## Decisions

Snapshot the request before awaiting provider work. Compare the verified durable state digest before each tool call. A changed digest invalidates the original preparation even when a new lease has the same holder. Keep time checks separate because expiry alone does not change stored state.

Use the existing checkpoint validator for shared metadata. Preserve the final locked comparison and check the completed worktree and graph fields on publication.

## Limits

An external call already in progress can finish after revocation. The guard prevents subsequent dispatch and checkpoint publication. It cannot roll back a remote operation or atomically lock the external index with the local state.
