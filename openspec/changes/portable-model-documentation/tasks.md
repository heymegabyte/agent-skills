# Checks

- [x] Check migration output against the previous TypeScript declarations.
- [x] Test generated links, deprecations and comment boundaries.
- [x] Verify Square reproduction, archive tests and MCP checks.

The original generator failed both documentation regression tests. All eight forge tests,
23 catalog tests and 58 MCP and controller tests passed after migration.
Removing only JSDoc comments produced identical declaration files before and after the documentation change.
The pinned Square replay still matched every route and both generated files.

Checked 3,051 model descriptions. All 73 newly introduced destination URLs returned page content
during review. That check does not establish fragment accuracy, uptime or historical API availability.
