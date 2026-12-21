## Context

The validation and generation commands must agree about the source inventory. No operation imports or starts a server.

## Decisions

- Reuse the audit's evaluation checks. The number of complete suites describes evidence on disk. It cannot establish test execution.
- Reject non-directory server entries and links at server, source and output boundaries. Check both known generator headers including server identity.
- Stage complete outputs in their destination directories. Rename guides first and the registry last. Individual renames are atomic on the same filesystem. A failure between renames requires a rerun.
- Treat the checkout as stable during an invocation. This CLI does not arbitrate competing writers.

## Verification

Use temporary fixtures for stale counts, invalid suites, duplicate IDs, links, manual content, clean checks and regeneration. Compare the real registry and generated guides offline.
