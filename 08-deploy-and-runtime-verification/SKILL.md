---
name: "deploy-and-runtime-verification"
description: "Use when deploying, rolling back or verifying live releases."
metadata:
  version: "2.1.0"
  updated: "2026-12-14"
  effort: "high"
  model: "sonnet"
license: "Rutgers"
compatibility: "Claude Code >=2.0.0, Agent Skills >=1.0.0"
submodules:
  - backup-and-disaster-recovery.md
  - changelog-and-releases.md
  - ci-cd-pipeline.md
  - critical-css.md
  - font-subsetting.md
  - gh-fix-ci.md
  - launch-day-sequence.md
  - pipeline-health-check.md
  - r2-lifecycle.md
  - service-worker.md
  - uptime-and-health.md
priority: 2
pack: "backend"
stage: stable
triggers:
  - "deploy"
  - "wrangler deploy"
  - "rollback"
  - "release provenance"
  - "release contract"
  - "registry publication"
  - "registry outage"
  - "retire public endpoint"
  - "verify delivery"
  - "offline package recovery"
  - "opentofu plan"
  - "saved infrastructure plan"
  - "shared D1 migrations"
paths:
  - "concern:cloudflare-workers"
---

# 08 — Deploy and Runtime Verification

**Staged work remains open.** Keep each planned item active through authorized activation, connection to its real consumer and verification of the live result. Improve the app beyond the first working path by closing material workflow gaps and testing failure and recovery. If blocked, pursue safe alternatives and finish independent work. Report the exact blocker, evidence and next action. Preserve access, rollout and safety limits.

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~2100 -->

Apply `rules/production-delivery-closure.md` to authorized release work. For package qualification, registry publication and offline package recovery, use [changelog and releases](changelog-and-releases.md).

For package-owned D1 migrations and OpenTofu plan review, use [CI and delivery](ci-cd-pipeline.md) for ledger ownership, combined rehearsal, primary schema verification and saved-plan identity checks.

## Mandatory deploy loop (every code change)

Respect read-only and local-only scope. For requested deployments, record BLOCKED if authorization, permissions, required review, recovery or validation is missing.
Share hosted and local preflight checks. Verify required assets exist before publishing.

1. Build, typecheck and test the final tree. Record its artifact digest and expected rollback target.
2. Acquire the per-app release lease. Commit only the tested tree and push normally to `main` through required controls.
3. Use one authorized deployment path for that commit. Observe a configured push deployment instead of starting a second one.
4. Purge affected CDN variants through the approved path. Check HTTP status and API success.
5. Verify serving revision, exact status, media type, headers and route-specific content on changed production URLs.
6. Check readiness and API bodies against their wire schemas. Reject HTML fallbacks and mismatched revisions.
7. Retry transient errors and stale revisions within a fixed limit. A confirmed candidate contract violation takes precedence.
8. Run real browser journeys and AI visual checks at six viewports for changed UI. Verify the persisted outcome.
9. Recover failed releases under the same lease. Release it after verification or recorded recovery.

## Retired endpoints and delivery evidence

For a sensitive retired endpoint, remove active UI entry points and define the
response for clients that still call the old route. Use a generic response
uniform across inputs and record existence. For permanent withdrawal of a
known public route, use `410 Gone` where its existence is safe to disclose.
Set `Cache-Control: no-store` and return before reading submission data or
performing side effects. Verify the declared methods and response contract on
the canonical production URL and known serving aliases. Check previously
cacheable variants through the authorized purge and verification path. Probe
with approved synthetic inputs and retain observations without private request
data, historical records, or credentials.

For email, webhook, analytics, and other external delivery claims, record the
strongest observed state: accepted by the app, queued, accepted by the provider,
or observed at the destination. Use an approved synthetic marker and a scoped
receiver lookup or receipt, tied to the operation ID, revision and timestamp.
When only a sender-side result exists, leave destination delivery unverified.

References: [HTTP status semantics](https://www.rfc-editor.org/rfc/rfc9110.html#name-410-gone)
and [Cloudflare URL purge and cache variants](https://developers.cloudflare.com/cache/how-to/purge-cache/purge-by-single-file/).

## Asset compatibility across Worker releases

For a Worker that serves content-hashed client assets, qualify the asset paths
needed by already-open pages during rollout and rollback. Use the version
routing and retention strategy supported by that deployment. When shipping
retained assets, verify the previous names and bytes before upload. Treat a
missing file, digest mismatch, collision, or SPA fallback document in place
of an asset as a release failure.

Keep the exact prepared upload directory or its digest manifest as release
evidence. Rehearse through the actual asset binding and after promotion verify
current and required retained paths against the prepared digests at the edge.
Use the serving aliases affected by the release. Treat a local binding test,
successful upload, or healthy homepage as evidence for that step only. Record
the serving Worker version with the edge result. See [Cloudflare version skew and static assets](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/).

## Deployment access

Confirm the approved account, Worker, environment and permissions before any write. On access failure, stop and report the missing permission. Keep credential values out of logs.

## Cloudflare CLI selection

Use the repository's pinned toolchain. Resolve the configured target before deployment. Use `--env production` only for a matching named environment.
Check non-inheritable bindings and variables for that target.

## Workers Builds (native CI/CD)

- Verify the connected repository, production branch, root directory and build and deploy commands in Workers Builds.
- Check branch triggers before pushing. A local Wrangler build block alone cannot connect a repository.
- Separate build-time inputs from Worker runtime bindings. Confirm the successful deployment ID independently of build status.

## Secrets management

Use project-approved secret references per `rules/secret-provisioning.md`. Verify required names and scope without exporting values or copying runtime secrets into build variables.

## D1 backup strategy

- Check Time Travel retention before migration. Current windows are 7 days on Workers Free and 30 days on Workers Paid.
- Record a pre-change bookmark and verify the recovery point. Check database and account limits for the actual plan.
- Retain approved exports independently when required. Rehearse restoration with isolated data. Account for temporary export restrictions.

## Rollback procedures

- **Worker** — confirm the prior version and compatible bindings, assets, schema and Durable Object migrations before `wrangler rollback`.
- **D1** — Worker rollback leaves data in place. Restoration needs separate authorization and a plan to reconcile intervening writes.
- **R2** — use immutable object keys with retained copies and verified digests. Check actual availability before switching references.
- **Recovery** — verify the serving version, retained assets and critical outcomes again. Record commit, version, timestamp and evidence.

## Gradual deployment gates

Use supported traffic splits only after testing both versions against shared state.
Define the baseline, minimum samples, observation window, error rate and latency limits before promotion.
Pause on insufficient evidence. Verify any automatic recovery mechanism before relying on it.

## Browser console gate

Capture diagnostic events before navigation per `rules/verification-loop.md`. Fail unexpected console, CSP, Trusted Types, resource and script errors.

## Cross-browser smoke

- Run six viewport projects across Chromium, Firefox and WebKit. Verify homepage, primary navigation and an approved synthetic form outcome.
- Require Lighthouse Performance ≥90, Accessibility ≥95, Best Practices ≥95 and SEO ≥95. Keep lab measurements separate from field data.

## Observability check post-deploy

Match the operation, timestamp and release to the configured server-side Sentry and Workers trace evidence.
Check consented PostHog or GA4 events and any applicable AI Gateway records. Record sampling gaps and unverified signals.

## GitHub auto-configuration

Keep GitHub Actions disabled by default. Reserve `workflow_dispatch` for explicitly approved one-off runs.
Require one deployment authority and respect branch protection.

## Per-deploy CHANGELOG entry

Reconcile release notes before final validation. Attach the actual deployment ID and live checks to the release record.

## Prompt Hydration deployment handoff

Deploy only when the hydrated acceptance evidence and subsequent verification receipts authorize the production edge. Use applicable operations, migration, maintenance, and cost rows from `coverageMatrix`; unresolved consequential assumptions remain blockers. Record the exact tested commit, deployment version, production checks, rollback state, and evidence IDs. This skill owns deployment procedure only—it does not repeat hydration, architecture conference, worker routing, or improvement logic.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

Use the delivery/status/telemetry packages mapped in `config/theme-tools-skill-map.json`; canonical shared-capability procedure remains in `rules/theme-tools-skill-integration.md`.

For material work, follow [the parallel delivery workflow](../rules/parallel-multi-swarm-orchestration.md).
