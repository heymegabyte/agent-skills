---
description: "Check project and agent drift against current contracts and repair authorized defects."
argument-hint: "[scope, optional]"
disable-model-invocation: true
---

<!-- <SUBAGENT-STOP>: skip this skill when running inside a subagent. Meta-skills must not leak into spawned subagent contexts. Source: obra/superpowers `using-superpowers` skill. -->
<SUBAGENT-STOP/>

Run the drift-detection checklist per [[drift-detection]].

**Purpose** — surface and fix architecture/feature/agent drift before it compounds.

**When to use** — before adding a major feature; after a multi-agent run; on demand.

**Inputs** — `$ARGUMENTS` (optional scope); else the current project + last run.

Checklist:

- Feature drift — UI/route/handler without matching flag, manifest, or `e2e/<slug>/` per [[feature-module-architecture]].
- Schema drift — Zod schemas duplicated outside the module's `schemas.ts`.
- Observability drift — Sentry/PostHog events missing `featureSlug` tag.
- Agent drift — registered specialist bypassed by a generic worker; agent def stale vs taxonomy; brief output contract decayed (signals per [[agent-selection]]).
- Doc drift — CLAUDE.md / FEATURES.md out of sync with code.
- Run `npm run validate:features` when the project exposes it.

Report the expected contract, observed behavior, severity and evidence for each discrepancy. Verify a schema or telemetry requirement actually applies before reporting drift. Treat grep results as leads.

Fix authorized defects at their source and rerun both the failing check and a nearby negative control. Report missing tools explicitly. Route changes to shared guidance through its owner. Apply [delivery checks](../rules/production-delivery-closure.md) for approved releases.
