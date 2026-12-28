# Locked builds

These results describe `22b63504`. See the [repeatable checks](tasks.md#recheck-from-the-repository-root) before relying on counts or versions.

- All 18 MCP servers compiled from three clean installations with `npm run check:mcp-builds -- --offline` after populating the npm cache. The tracked Resend JavaScript matched exactly.
- Both generated lockfiles match apart from root names. ProjectSites and the gateway installed their own graphs. All four independent MCP lockfile installs passed `npm ls --all` and built successfully.
- All 24 catalog tests passed, including negative controls for missing records, invalid integrity, incompatible manifests and divergent locks.
