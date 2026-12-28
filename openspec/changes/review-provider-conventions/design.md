## Decisions

**Architect Role:** assigned

Read each platform variant from platforms.json and compare shared claims. Preserve platform-specific configuration. Limit the generator to owned files and skip symlinks. Prefer native documentation and local behavior over version-independent assumptions. Verify both normal and failure cases without model calls. Check that source changes survive another generation pass.
