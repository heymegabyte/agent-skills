- [x] Reproduce failures offline and compare the paired variants.
- [x] Correct generation, checked-in handlers and stale runtime artifacts.
- [x] Verify the fleet, package and regression cases.

## Recheck from the repository root

Run `node --test tests/mcp-requests.test.mjs`. The recording transport verifies request construction without sending provider traffic.
