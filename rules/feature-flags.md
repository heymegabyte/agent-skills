---
last_reviewed: 2026-06-29
superseded_by: null
name: "feature-flags"
priority: 2
pack: "core"
triggers:
  - "feature flag"
  - "rollout"
---

# Feature Flags

Reserve a flag for every new feature. Start with `enabled=0, rollout_percent=0, stage='experimental'` and expose governed controls at `/admin/feature-flags`.

## Evaluation and governance

- Use Cloudflare Flagship through its approved Workers binding and OpenFeature integration. Verify the app, environment and supported SDK against the project lockfile.
- Reuse the shared flag interface. Keep D1 governance for existing registries and document the source of truth for audience, state and each override.
- Before migration compare disabled, targeted, missing and error results. Confirm rollout and stop parity with isolated identities before switching evaluation.
- Publish reviewed registry changes through an authorized sync. Verify each destination and revision. Keep credentials server-side.

## Decision order

1. Enforce authorization and tenant boundaries. An emergency stop takes precedence over all overrides and rollout decisions.
2. Check the authoritative stop before effects. If its state is unavailable, deny protected work. KV invalidation alone cannot enforce an immediate stop.
3. Apply only authorized scoped overrides under the stage policy. Never interpret a valid false evaluation as a provider miss.
4. Use a disabled default on unknown flags and evaluation errors. Allow a documented D1 fallback only for a verified current revision under the same stop policy.
5. Keep targeting keys opaque and stable within environment and tenant. Test bucket stability, missing keys, overrides and changes to targeting.

## Server and admin surfaces

- Gate handlers, background consumers and UI entry points. Use a 404 for unavailable routes where required by the project. UI visibility grants no access.
- Return only the caller’s eligible flag booleans from `/api/feature-flags`. Isolate caches by tenant, environment and targeting identity.
- Revalidate at sign-in, sign-out, tenant switch and admin mutation. Show a safe disabled state during loading or failure.
- Require scoped admin access, input validation, concurrency checks and an audit entry with actor, reason, timestamp and bounded before/after state.
- Provide key and description search, stage filters, rollout, promotion, emergency stop, override controls and change history.

## Registration

- Follow the [D1 registry schema](../reference/feature-flags.md). Use lowercase snake_case keys up to 32 characters. Keep overrides and audit history separate.
- Record `owner_email`, a 240–1,200 character description covering purpose, audience, surfaces, off behavior and acceptance, and a retirement plan.
- Populate `e2e_tests` with at least one Playwright spec and `smoke_steps` with three or more checks executable in two minutes. Block promotion on missing evidence.
- Exercise both states and the unavailable provider path. Verify the actual release with isolated test identities.

## Stages

- **experimental** starts off at zero. Only explicitly authorized test overrides can expose a draft.
- **beta** starts with a reviewed 5–25% eligible audience after code and unit checks. Verify a week without P1 incidents and zero axe violations.
- **stable** targets 100% after at least two weeks in beta, approved release checks and the local Lighthouse gate of 95 or higher.
- **deprecated** requires a deployed replacement, end-of-life notice and a documented migration window. Review stale flags quarterly.
- **killswitch** disables exposure even if the previous percentage is retained for recovery. Re-enable deliberately after verifying the fix.
- Review stable flags after 30 days at 100%. Remove obsolete checks only after verifying consumers and a separate emergency control where needed.
