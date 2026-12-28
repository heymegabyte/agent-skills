## Verification

- [x] Reproduce outcome loss and shipping drift.
- [x] Verify generated helper behavior and all checked-in copies against SQLite.
- [x] Validate the release archive and catalog.

## Recheck from the repository root

Run `node --test tests/mcp-audit.test.mjs tests/openapi-forge.test.mjs`. The fixtures use local SQLite and controlled timers. Check deployed bindings and record delivery separately.
