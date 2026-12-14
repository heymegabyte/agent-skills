---
name: "CI/CD Pipeline"
version: "1.4.0"
updated: "2026-12-14"
description: "Verify candidate reports, infrastructure plans, D1 migration history and the serving release independently of GitHub Actions."
---

# CI/CD pipeline

Keep GitHub Actions disabled by default. Run all gates locally or on an approved independent runner for direct main changes and PRs. The [manual-only exception](../rules/github-actions-manual-only.md) covers authorized, one-off AI requests for parallel commands. Routine checks and releases must work without it.

## Check a saved OpenTofu plan

- Use the project’s pinned providers and review process. Keep the saved binary and `tofu show -json` output in private temporary storage. The JSON can contain sensitive values.
- Require successful rendering and Conftest evaluation. Run the project’s plan policy separately from workflow-permission rules. Include the shared `@theme-tools/testing/conftest/opentofu-plan-safety.rego` export where applicable.
- For MCP Cloudflare infrastructure, confirm the repository exposes `npm run plan:check -- <saved-plan>` before use. Follow its offline runbook for the qualified package bundle, prepared lockfile and provider plugins.
- Record the SHA-256 of the reviewed binary, scope and policy version. Compare the digest again before any authorized apply. Replan on drift.

## Rehearse shared D1 migrations

1. Identify the activated operations. Stateless adapters may need no schema. For stateful use record the consumer revision, package archive digest, database identity, binding and writer.
2. For separate package and consumer sequences configure distinct Wrangler `migrations_dir` and `migrations_table` values. Read the configured primary. Match ledger names in applied order to preserved baseline bytes and digests.
3. Stop for missing history on existing managed tables. Reconstruct the verified baseline in isolated D1 with synthetic data. Rehearse the combined order, serialize writers, verify the runtime journey and repeat to prove a no-op.
4. Before activation recheck both ledgers and issue a targeted read-only query selecting required columns with `LIMIT 0` on the primary. Test actual data behavior separately. Preserve a recovery point.

## Verify each candidate

Use the repository’s frozen toolchain and full scripts. In an npm consumer with the following locked binaries, run in a clean checkout. Prepare the browser runtime and an isolated test server through the project’s configured harness.

```bash
set -euo pipefail
npm ci
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/eslint . --max-warnings=0
./node_modules/.bin/prettier --check .
./node_modules/.bin/vitest run --coverage
npm run build
./node_modules/.bin/playwright test
```

Retain reports, coverage and traces even on failure. Include [conditional checks](../reference/conditional-ci-gates.md). Define the required names, including each shard, before running. Bind results to the full source revision and SHA-256 of the candidate artifact through the trusted build record. Verify each referenced report independently.

The first helper checks that record for one candidate. The second compares one migration sequence using independent digest receipts. Wrangler migration filenames alone cannot establish the bytes applied.

```js
const text = value => typeof value === 'string' && value.trim().length > 0;
const sha = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);

export function verify(plan, reports) {
  if (!text(plan.revision) || !/^[a-f0-9]{40}([a-f0-9]{24})?$/.test(plan.revision) || !sha(plan.digest) ||
      !Array.isArray(plan.required) || !plan.required.length || !plan.required.every(text) ||
      !Array.isArray(reports)) throw Error('Invalid candidate');
  const remaining = new Set(plan.required);
  if (remaining.size !== plan.required.length) throw Error('Duplicate check');
  for (const row of reports) {
    if (!remaining.delete(row.name) || row.revision !== plan.revision ||
        row.digest !== plan.digest || row.status !== 'passed' || !text(row.evidence)) {
      throw Error('Unverified check');
    }
  }
  if (remaining.size) throw Error('Missing checks: ' + [...remaining].join(', '));
}

export function pending(files, applied) {
  if (!Array.isArray(files) || !Array.isArray(applied) || applied.length > files.length) {
    throw Error('Invalid history');
  }
  const names = new Set();
  for (const [i, file] of files.entries()) {
    if (!text(file.name) || names.has(file.name) || !sha(file.digest)) throw Error('Invalid migration');
    names.add(file.name);
    if (i < applied.length && (applied[i].name !== file.name || applied[i].digest !== file.digest)) {
      throw Error('Reconcile migration history');
    }
  }
  return files.slice(applied.length);
}
```

## Preview and publish

- Keep any authorized preview isolated with its own bindings. Record its URL and results. Recheck the exact approved main revision after integration.
- Under one per-app release lease, verify the approved origin, account, environment, candidate digest and rollback target. Run the project release command once. Record the provider deployment ID, serving version IDs and traffic allocation.
- Purge the authorized cache scope including affected variants. Check HTTP status and the API result. Reconcile a timeout against current state before retrying.

## Tools and acceptance

Discover available MCP operations at runtime. Use GitHub for PR evidence, Cloudflare for configuration and deployment records, and Playwright for rendered journeys, screenshots, console and network diagnostics.

Follow the [launch sequence](launch-day-sequence.md). Verify the serving version through fresh [health JSON](uptime-and-health.md), then check asset types, page content, synthetic user outcomes, backend telemetry and Lighthouse budgets. Use bounded retries and recheck deployment identity after the observation window.

Missing checks, failed purges or ambiguous release identity block completion. Record the active version and follow authorized recovery. A Worker rollback leaves storage changes in place. Use the data recovery procedure when necessary.
