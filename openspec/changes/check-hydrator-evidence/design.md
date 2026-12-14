## Review selection

- The hydrator validates all incoming receipts and deduplicates by digest. Truncating this ordered list discarded late domains even if all seven reviews fit.
- Reserve the first unique review of each domain. Fill remaining slots in review-first order, then retain the original relative order for replay.
- [ECMAScript collection iteration](https://tc39.es/ecma262/multipage/keyed-collections.html#sec-map.prototype.values) and [stable sorting](https://tc39.es/ecma262/multipage/indexed-collections.html#sec-array.prototype.sort) support repeatable selection. The policy retains submission order within a priority class.
- Preserve [file resolution](https://nodejs.org/docs/latest-v24.x/api/fs.html#fsrealpathsyncpath-options) and [byte-level hashes](https://nodejs.org/docs/latest-v24.x/api/crypto.html#hashupdatedata-inputencoding) even past the limit. A content match alone cannot prove a reviewer's judgment.

## Dependencies

- [Notion workspace guidance](https://www.notion.com/help/create-delete-and-switch-workspaces) describes an account participating in multiple workspaces. Start with identity, then add workspace membership. This order is a local implementation choice.
- Use task IDs for prerequisites, following the [job dependency model](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idneeds). Preserve the original capability graph separately. No external workflow runs.
- An offline [topological walk](https://docs.python.org/3/library/graphlib.html) checks all three generated graphs for cycles and missing dependencies. Require each dependent task to wait for every workflow of each prerequisite capability.

## Traceability

- [Provenance relationships](https://www.w3.org/TR/prov-dm/) need resolvable endpoints. Scenario-specific test IDs now point through the trace to a shared workflow and channel check.
- Keep [browser journeys](https://playwright.dev/docs/best-practices#test-user-visible-behavior) for visible success and [API checks](https://playwright.dev/docs/api-testing) for failed transitions. These are planning channels. A plan alone cannot establish that either check passed.
- Export both queues and round-trip their contents in the [Node test runner](https://nodejs.org/docs/latest-v24.x/api/test.html) alongside all scenario traces.
