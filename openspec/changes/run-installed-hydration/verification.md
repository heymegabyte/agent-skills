# Verification

- On Node 24.24.0, a clean offline install of the original archive failed with ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING. The linked CLI, wrapper and native hook all failed.
- Run `npm run check:catalog` to install the packed revision offline and exercise all three entry points with a fresh home and paths containing spaces. The wrapper and CLI returned matching IDs and routes. The hook emitted the website manifest. Six malformed invocations produced errors and empty stdout.
- Run `node --test tests/route-health.test.mjs tests/prompt-hydration-entrypoints.test.ts tests/prompt-hydrator.test.ts` for source compatibility. All 16 tests passed.
- Node may print an experimental API warning on stderr. Tests parse stdout separately. No live research broker or registry publish was exercised.
