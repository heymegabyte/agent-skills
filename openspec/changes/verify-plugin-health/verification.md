# Verification

- The first four fixture tests failed against the previous doctor and SessionStart hook. All six doctor tests now pass inside the 22-test catalog suite.
- `npm run check:catalog` installed an offline local tarball with 594 required files and ran the exact three shipped commands under a path with spaces. It validated the routed context, claim listing, reminder and fresh doctor JSON.
- An intermediate run timed out on the default route. Both profiles passed the full rerun within the original timeout with all seven critical references.
- `python3 -B bin/__tests__/skill_router_test.py` passed 43 tests. `node --test bin/change-ownership.test.mjs tests/control-plane-doctor.test.ts tests/route-health.test.mjs` passed 10.
- The shipped manifest is checked separately from user settings. Runtime activation, policy overrides and provider availability require client evidence. No production index, user settings or receipts were refreshed.
