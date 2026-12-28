---
name: "production-delivery-closure"
description: "Close every authorized code-changing prompt with validation, exact-commit integration, production deployment, and runtime verification."
last_reviewed: 2026-11-22
superseded_by: null
priority: 2
pack: "core"
triggers:
  - "code change"
  - "ship"
  - "deploy"
  - "production"
paths:
  - "*"
---

# Production Delivery Closure

Treat delivery as part of implementation, not a future recommendation.

## Activation

Run this closure whenever the current prompt produces authorized repository changes. Do not activate it for read-only analysis or when the user explicitly requests local-only work or prohibits deployment.

## Ordered release boundary

1. Inspect repository release instructions, push-triggered workflows, branch policy, production target, health checks, and rollback path.
2. Run the repository-prescribed narrow and full validation suites. A failing required gate blocks integration.
3. Confirm the intended diff and exclude unrelated work. Commit only the tested tree with a clear conventional commit.
4. Reconcile normally with the remote and push the exact tested commit to `main`; never force-push or conceal a rejected push.
5. Deploy that exact commit through the established production path. Use Cloudflare Workers/Pages tooling when the repository is Cloudflare-hosted; do not invent a second path.
6. Verify the real production domain with smoke tests and critical E2E journeys, including response status, changed behavior, browser console, failed network requests, health/observability signals, and deployed commit/version identity.
7. Fix forward and repeat the ordered release boundary, or execute the documented rollback when production verification fails.

Validation, commit, push, deploy, and exact-commit verification are a serialized integrity boundary. Never deploy an uncommitted, untested, different, or subsequently modified tree.

## Safe parallelism

Before the serialized boundary, parallelize independent research, implementation, test generation, review, and verification preparation whenever isolation and ownership make collisions unlikely. During final validation, run independent compatible gates concurrently when the repository permits it. In parallel with delivery preparation, extract reusable UI/application value to `theme.tools`, reusable machine configuration to `install.doctor`, and reusable agent behavior to `agent-skills`; validate and release each touched repository under its own policy. Do not let parallel work mutate the release candidate after its commit identity is frozen.

## Fail closed

Do not commit, push, deploy, publish, migrate, purge, or mutate production when authority or credentials are unavailable; destructive approval or a recovery path is missing; required validation fails; the repository requires PR/review; the user prohibited deployment; or production provenance cannot be verified. Complete safe work, preserve the tested state, and report `BLOCKED` with the precise gate, evidence, impact, and single next action. Never reinterpret a deployment preference as permission to bypass host, repository, provider, or user controls.

The final report identifies the commit, production URL, deployment/version receipt, validation and production E2E results, rollback procedure, and every `PASS`, `FAIL`, `SKIP`, `BLOCKED`, or `UNVERIFIED` item without inflating evidence.
