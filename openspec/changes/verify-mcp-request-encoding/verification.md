# Request encoding verification

These results describe `8d52013c`. See the [repeatable checks](tasks.md#recheck-from-the-repository-root) before relying on counts or versions.

- Reproduced invalid GET bodies, extra JSON nesting, malformed paths and missing form encoding using synthetic input and a recording Fetch implementation. Fixed test data for email addresses and positive integer IDs.
- Ran `npm ci --ignore-scripts` and `npm run check:mcp-catalog`. All 22 tests passed. All 676 generated handlers constructed one request per positive case matching a documented local verb and path. The checked-in Resend build matched source for 83 requests. Invalid shapes, missing identifiers and oversized batches were rejected.
- Checked the original ordered names and compared all 1,684 disabled branch spans with revision 0950da26. No name, order or disabled code change. The 114 pre-existing name notices remain.
- Compiled all 16 generated servers and new plain and hardened stdio fixtures using TypeScript 5.9.3 and 7.0.2, Node types 22.20.8, SDK 1.32.2 and Zod 3.25.76. Refreshed the tracked Resend output with TypeScript 5.9.3.
- `npm run check:catalog` verified 633 files, four unpacked client tests and 22 catalog tests. `npm run test:forge` passed all four tests separately. The request tests use the local operation guides as references. They cannot establish current remote availability, provider-specific authorization, or success with real data. No external operations were issued.
