- [x] Compare manifests and locked package identities.
- [x] Exercise mismatched graph and missing package controls.
- [x] Compile 18 offline builds and verify the tracked output.

## Recheck from the repository root

Run `node bin/check-mcp-builds.mjs --offline`. Populate the npm cache for the effective registry first. The structural check alone skips compilation.
