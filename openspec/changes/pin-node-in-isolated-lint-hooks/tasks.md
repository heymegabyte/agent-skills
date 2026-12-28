- [x] Show the inherited path selects a harmless stand-in instead of the parent runtime.
- [x] Pin the runtime for the isolated fixture and document bounded cleanup.
- [x] Verify the hook cases, executable controls, and rollback.

## Verification

- A failing stand-in exited 73 with the inherited PATH. Another exited 73 beside a versioned parent when the fixture used only its directory.
- The exact executable link passed the shell check with a versioned parent and with no inherited PATH. Applying and reversing the patch restored both original file digests.
- On macOS with Node 24.24.0, all 13 bootstrap and hook cases passed after installing locked dependencies. Both pinned tool checks ran.
- On Ubuntu with Node 24.22.2, four hook cases passed. The two optional tool checks were skipped. The temporary scope exited and the fixture was removed.
- These checks cover the local fixture. Fleet distribution and timeout cleanup under a real runaway load were not tested.
