## Verification

- [x] Reproduce drift in isolated records and output directories.
- [x] Validate all checked-in lockfiles and rebuild the MCP servers.
- [x] Verify the provider and discovery contracts with offline fixtures.

## Recheck from the repository root

Run `node --test tests/mcp-builds.test.mjs`. Run the offline build with a populated npm cache to verify actual compiled bytes.
