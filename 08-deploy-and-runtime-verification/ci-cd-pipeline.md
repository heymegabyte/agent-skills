---
name: "CI/CD Pipeline"
version: "1.3.0"
updated: "2026-12-13"
description: "Run release gates locally or on approved independent runners. Rehearse migrations and verify previews, deployments and edge results."
---

# CI/CD Pipeline

Run each required check on the exact candidate before integration, including direct main changes and contributor PRs. Use local execution or an approved runner independent of GitHub Actions. The [manual-only exception](../rules/github-actions-manual-only.md) is reserved for exceptional AI-triggered parallel commands. Keep the release path functional without it.

## Check a saved OpenTofu plan

When the project uses OpenTofu, use its existing plan and review procedure.
Render the full saved plan with `tofu show -json` in private temporary
storage. Use the project's own Conftest policy and the shared
`@theme-tools/testing/conftest/opentofu-plan-safety.rego` export where
applicable. Keep OpenTofu policies separate from workflow-permissions
policies when invoking Conftest. Fail the gate if rendering or policy
evaluation fails. Capture the saved binary plan's SHA-256 with the
review and verify it again before any authorized apply.

For the MCP Cloudflare infrastructure, `npm run plan:check -- <saved-plan>`
performs the read-only check and prints the digest. The MCP runbook
documents the offline procedure for the qualified package bundle,
prepared lockfile, and preinstalled provider plugins.

## Release shared D1 migrations on a consumer database

Confirm which packaged operations the consumer actually activates. A stateless
adapter can use the same dependency without needing its database schema. For
stateful operations, identify the package release, archive digest, migration set,
consumer revision, and authoritative database binding before preparing changes.

Use the published package SQL and preserve its ordering and ownership. Where
the package and consumer maintain independent sequences on one D1 database,
use separate Wrangler migration directories and ledgers. Read the configured
primary before applying anything. Compare the applied filenames and preserved
baseline bytes against the pinned releases. Stop for reconciliation if a
package table has no trusted ledger history or if the managed ledger is not
an ordered prefix. [Wrangler migration configuration](https://developers.cloudflare.com/d1/reference/migrations/#wrangler-customizations)

Rebuild the observed production baseline from its recorded files in isolated
D1. Rehearse the intended package and consumer apply order, rerun to demonstrate
a no-op, and verify the resulting schema and the affected runtime journey. Use
synthetic data for the rehearsal. Keep the migration writers serialized.

Before Worker activation, verify each ledger and compile a targeted read-only
query against the required tables and columns on the configured primary. A
zero-row query can establish column availability without reading tenant records.
Record schema evidence separately from package publication, apply receipts,
and edge verification. A Worker rollback preserves storage changes. Use the
existing data recovery procedure if the schema or data requires recovery.

## Verify each candidate

Use the repository's frozen package manager, toolchain, full test scripts and coverage thresholds. For an npm project with these local binaries, start with the following commands in a clean checkout. Prepare the approved browser image and start the project's isolated test server before browser tests.

```bash
set -euo pipefail
npm ci
npm exec --offline -- tsc --noEmit
npm exec --offline -- eslint . --max-warnings=0
npm exec --offline -- prettier --check .
npm exec --offline -- vitest run --coverage
npm run build
npm exec --offline -- playwright test
```

Preserve test reports, traces, screenshots and coverage on failure as well as success. Verify every expected shard completed. Block integration on missing or failing results. Use the [conditional checks](../reference/conditional-ci-gates.md) for additional features.

## Preview and publish

1. For an authorized preview, use the project's isolated preview target and bindings. Run the browser suite there and record the preview URL. Post a PR comment only with permission.
2. For production, verify the tested revision matches the approved main revision, target account and deployment environment. Record the previous release for rollback. Keep PR and preview runs separate from production authority.
3. Verify scoped deployment and cache access through the approved broker. Run the project's release command, such as `npx wrangler deploy` for a qualified Worker. Record the deployment ID and purge the authorized cache scope. Verify the purge result.
4. If publish, purge or verification fails, retain the result, identify the active version and follow the project's authorized recovery process. A successful push alone leaves deployment unverified.

## MCP Tools Available

### GitHub MCP (`mcp__github-mcp__*`)

- **`list_pull_requests`** — check open PRs and their CI status
- **`pull_request_read`** — read PR details including check results

### Playwright MCP (`mcp__playwright__*`) — for E2E in CI verification

- **`browser_navigate`** — navigate to preview / production URL post-deploy
- **`browser_take_screenshot`** — screenshot pages for visual regression
- **`browser_snapshot`** — get accessibility tree for a11y checks
- **`browser_console_messages`** — check for JS errors on deployed pages
- **`browser_network_requests`** — verify API calls succeed (no 4xx / 5xx)

### Cloudflare MCP — for deployment verification

- **`workers_get_worker`** — verify Worker deployed successfully
- **`workers_list`** — list all Workers and their status

## Deployment Verification Patterns

Confirm the intended version is serving traffic. Verify the production URL, health endpoint, metadata images and favicon against the release contract. Use bounded retries for edge propagation. In this npm example supply the production origin and the project's actual health path.

```bash
set -euo pipefail
: "${PROD_URL:?Expected production origin}" "${HEALTH_PATH:?Expected health path}"
status=$(curl --silent --show-error --max-time 15 --output /dev/null --write-out '%{http_code}' "${PROD_URL}${HEALTH_PATH}")
test "$status" = 200
npm exec --offline -- playwright test tests/smoke.spec.ts
```

Check the health response body and asset types as well as status codes. Verify critical user journeys, browser console and backend telemetry. Run the pinned Lighthouse audit on the released URL, enforce the project's performance budget and retain its report.

## Acceptance criteria

- Every main revision and PR under review has matching type, lint, format, unit, coverage, build and browser results.
- All expected reports and any authorized preview URL are recorded against that revision.
- Production has a verified revision, deployment and purge receipt, rollback target, healthy endpoint, smoke tests and Lighthouse results.
- Missing authority or incomplete checks are recorded as blocked. A failed required check stops release.
