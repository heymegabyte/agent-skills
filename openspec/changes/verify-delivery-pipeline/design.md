# Reconcile delivery evidence

The former shell example only asserted HTTP 200. A stale version or HTML fallback could satisfy it. The revised guide uses the repository’s existing health and launch contracts. Independent reports must cover the planned checks and identify the same revision and artifact. D1 baseline receipts remain distinct from the provider’s ledger.

The old repair path referenced a missing helper and a field absent from the documented CLI output. Installed GitHub CLI 2.92.0 lists `link` and `bucket`. Its JSON exporter returns before normal aggregate exit classification. Keep check inspection independent of release authority.

## Section research

### 08-deploy-and-runtime-verification/ci-cd-pipeline.md

- Lines 1–11. Apply the manual-only policy and keep the normal release independent. [disable](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository), [triggers](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows).
- Lines 12–18. Review the saved plan privately and preserve its exact binary digest. [plan](https://opentofu.org/docs/cli/commands/plan/), [show](https://opentofu.org/docs/cli/commands/show/), [conftest](https://www.conftest.dev/), [crypto](https://nodejs.org/api/crypto.html).
- Lines 19–25. Separate ledger ownership and rehearse migrations with primary checks and recovery evidence. [migrate](https://developers.cloudflare.com/d1/reference/migrations/), [d1](https://developers.cloudflare.com/d1/worker-api/d1-database/), [restore](https://developers.cloudflare.com/d1/reference/time-travel/).
- Lines 26–39. Use the lockfile and installed tools, avoiding fallback downloads. [ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/), [exec](https://docs.npmjs.com/cli/v11/commands/npm-exec/), [tsc](https://www.typescriptlang.org/tsconfig/noEmit.html), [eslint](https://eslint.org/docs/latest/use/command-line-interface), [prettier](https://prettier.io/docs/cli), [vitest](https://vitest.dev/guide/coverage.html), [playwright](https://playwright.dev/docs/best-practices).
- Lines 40–63. Predefine the complete shard inventory and bind reports to candidate identity. [git](https://git-scm.com/docs/git-rev-parse), [crypto](https://nodejs.org/api/crypto.html), [shards](https://playwright.dev/docs/test-sharding).
- Lines 64–79. Compare migration names and archived digests before identifying unapplied files. [migrate](https://developers.cloudflare.com/d1/reference/migrations/), [crypto](https://nodejs.org/api/crypto.html).
- Lines 80–85. Separate bindings and confirm the deployment and purge scope. [binding](https://developers.cloudflare.com/workers/wrangler/environments/), [deploy](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/), [purge](https://developers.cloudflare.com/cache/how-to/purge-cache/purge-by-single-file/), [cache](https://developers.cloudflare.com/api/resources/cache/methods/purge/).
- Lines 86–92. Discover supported tools and verify active versions, user journeys and rollback limitations. [ghmcp](https://github.com/github/github-mcp-server), [cfmcp](https://developers.cloudflare.com/agents/model-context-protocol/mcp-servers-for-cloudflare/), [pwmcp](https://github.com/microsoft/playwright-mcp), [metadata](https://developers.cloudflare.com/workers/runtime-apis/bindings/version-metadata/), [lighthouse](https://developer.chrome.com/docs/lighthouse/overview/), [rollback](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/).

### 08-deploy-and-runtime-verification/gh-fix-ci.md

- Lines 1–11. Read existing check evidence without enabling workflows. [disable](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository), [checksapi](https://docs.github.com/en/rest/checks/runs).
- Lines 12–26. Resolve the selected repository, host, PR and head revision around the snapshot. [auth](https://cli.github.com/manual/gh_auth_status), [view](https://cli.github.com/manual/gh_pr_view), [checks](https://cli.github.com/manual/gh_pr_checks).
- Lines 27–39. Use the documented JSON fields and inspect nonpassing rows even on successful export. [checks](https://cli.github.com/manual/gh_pr_checks), [raw](https://raw.githubusercontent.com/cli/cli/v2.92.0/pkg/cmd/pr/checks/checks.go).
- Lines 40–54. Keep external references distinct from same-repository run identifiers. [url](https://nodejs.org/api/url.html), [workflow](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 55–61. Verify run, attempt, job and event identity before interpreting logs. [run](https://cli.github.com/manual/gh_run_view), [logs](https://docs.github.com/en/actions/monitoring-and-troubleshooting-workflows/monitoring-workflows/using-workflow-run-logs), [triggers](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), [ghjob](https://docs.github.com/en/rest/actions/workflow-jobs).
- Lines 62–66. Reproduce locally and distinguish the new evidence from prior reports. [ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/), [checksapi](https://docs.github.com/en/rest/checks/runs), [playwright](https://playwright.dev/docs/best-practices).

### tests/delivery-pipeline.test.mjs

- Lines 1–14. Extract the shipped JavaScript and guard against stale references. [node](https://nodejs.org/api/test.html), [checks](https://cli.github.com/manual/gh_pr_checks).
- Lines 15–51. Reject stale, duplicate or incomplete candidate reports. [shards](https://playwright.dev/docs/test-sharding), [git](https://git-scm.com/docs/git-rev-parse), [crypto](https://nodejs.org/api/crypto.html).
- Lines 52–64. Reject altered, duplicated and reordered migrations. [migrate](https://developers.cloudflare.com/d1/reference/migrations/), [crypto](https://nodejs.org/api/crypto.html).
- Lines 65–80. Keep ambiguous states and missing inventories unresolved. [checks](https://cli.github.com/manual/gh_pr_checks), [raw](https://raw.githubusercontent.com/cli/cli/v2.92.0/pkg/cmd/pr/checks/checks.go).
- Lines 81–98. Require a matching origin, repository and run link. [url](https://nodejs.org/api/url.html), [workflow](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 99–109. Reject truncated object IDs and accept full Git hash lengths. [git](https://git-scm.com/docs/git-rev-parse).

## External boundary

The suite uses local receipts and CLI-shaped fixtures. It performs no GitHub requests, deployments, Terraform or OpenTofu operations, database changes or cache purges. The examples check identity and completeness. They cannot authenticate evidence or prove production behavior.
