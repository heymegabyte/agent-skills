# Publish and verify the D1 registry example

The extracted guide failed link validation despite a valid checkout. Include the DDL in the npm file list and compare both it and the policy with their packaged bytes. Preserve disabled drafts, retain a prior percentage during an emergency stop and check governance before promotion.

## Source review

### reference/feature-flags.md

- Lines 1–8. Keep the decision contract distinct from the D1 table. [openfeature.dev flag-evaluation](https://openfeature.dev/specification/sections/flag-evaluation/), [developers.cloudflare.com sql-statements](https://developers.cloudflare.com/d1/sql-api/sql-statements/).
- Lines 9–13. Require a non-null bounded lowercase key and reject empty segments. [www.sqlite.org lang_createtable](https://www.sqlite.org/lang_createtable.html), [www.sqlite.org lang_expr](https://www.sqlite.org/lang_expr.html).
- Lines 14–19. Check the stored rollout integer, enabled values and stage. [www.sqlite.org datatype3](https://www.sqlite.org/datatype3.html), [www.sqlite.org lang_createtable](https://www.sqlite.org/lang_createtable.html).
- Lines 20–24. Validate the test list as a JSON array. [www.sqlite.org json1](https://www.sqlite.org/json1.html).
- Lines 25–31. Keep UTC defaults and consistent stop states. [www.sqlite.org lang_datefunc](https://www.sqlite.org/lang_datefunc.html), [www.sqlite.org lang_createtable](https://www.sqlite.org/lang_createtable.html).
- Lines 32–38. Distinguish a draft from a production-ready record and a migration. [developers.cloudflare.com migrations](https://developers.cloudflare.com/d1/reference/migrations/), [openfeature.dev flag-evaluation](https://openfeature.dev/specification/sections/flag-evaluation/).

### tests/flag-schema.test.mjs

- Lines 1–8. Execute the published example in memory. [nodejs.org sqlite](https://nodejs.org/api/sqlite.html), [nodejs.org test](https://nodejs.org/api/test.html).
- Lines 9–23. Verify defaults, repeat creation and invalid settings. [www.sqlite.org lang_createtable](https://www.sqlite.org/lang_createtable.html), [www.sqlite.org json1](https://www.sqlite.org/json1.html).
- Lines 24–31. Reject invalid keys and re-enabling a stopped flag. [www.sqlite.org datatype3](https://www.sqlite.org/datatype3.html), [openfeature.dev flag-evaluation](https://openfeature.dev/specification/sections/flag-evaluation/).
- Lines 32–36. Check the policy for competing precedence claims. [developers.cloudflare.com how-kv-works](https://developers.cloudflare.com/kv/concepts/how-kv-works/), [developer.mozilla.org Cache-Control](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control).

### rules/feature-flags.md

- Lines 41–41. An emergency stop overrides pinned decisions. [openfeature.dev flag-evaluation](https://openfeature.dev/specification/sections/flag-evaluation/).
- Lines 53–53. Avoid stale personalized decisions and document propagation limits. [developers.cloudflare.com how-kv-works](https://developers.cloudflare.com/kv/concepts/how-kv-works/), [developer.mozilla.org Cache-Control](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control).

### package.json

- Lines 235–235. Include the referenced DDL in package files. [docs.npmjs.com package-json](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/), [docs.npmjs.com npm-pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/).

### bin/check-package-closure.mjs

- Lines 92–92. Require both files in the byte comparison. [docs.npmjs.com npm-pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/).

## Verification boundary

SQLite exercises the DDL and negative controls. No D1 database was migrated or queried. Actual stop propagation and promotion policy require application-level tests.
