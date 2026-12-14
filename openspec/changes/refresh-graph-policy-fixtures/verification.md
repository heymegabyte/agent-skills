# Graph fixture verification

On a pristine archive of 0950da26e89c793cb002b6edd5493dbe1aa17385, the original Python adapter test failed in the initial dispatch binding. The checkpoint version was 1.5.0 and the policy version was 1.6.0. The live fixture passed the same old version through graph preparation to the binding check. Both now read the active version. Production code is unchanged.

Using Node 24.24.0 and Python 3.15.2 on macOS:

- From control-plane, `python3 -m unittest -k test_javascript_codex_derives_graph_binding_from_durable_state tests.test_cli_adapter` passed after the fix. The additional state was saved normally with a different version. Its binding failed with the policy mismatch diagnostic and no stdout. Replacing the stale version with the current version in memory made the new negative assertion fail as expected.
- From control-plane, `python3 -m unittest -v -k graph tests.test_cli_adapter` passed all 11 graph cases.
- From the root, `node --experimental-strip-types --test --test-concurrency=1 tests/context-graph*.test.ts` passed five tests and skipped the live canary. Its version lookup resolved to 1.6.0 in isolation. A verified Codebase Memory v0.12.1 executable was unavailable via CBM_CANARY_BINARY, so live graph indexing and queries remain unverified.
