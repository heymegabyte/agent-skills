# Proposal

> **Architect:** codex

**Architect Role:** assigned

## Why

The repository already promotes predictive completeness, broad context, and OpenSpec, but those ideas are distributed and sometimes over-broad: agents can either under-deliver the literal request or expand scope without enough evidence. This change establishes one durable outcome contract: satisfy the explicit request and the user's evidence-backed desired outcome after proportionate context hydration, then express material work as an implementation-ready OpenSpec plan.

## What Changes

- Make intent-complete delivery a core philosophy in `CLAUDE.md`, the operating-system skill, and the canonical rules that govern planning, implementation, and verification.
- Define an evidence hierarchy for inferring desired outcomes from the current request, repository truth, approved artifacts, durable preferences, prior decisions, and verified external facts.
- Define proportionate context hydration with required sources, stop conditions, conflict handling, and a prohibition on indiscriminate context loading.
- Require material work to translate the desired outcome into OpenSpec capabilities, acceptance criteria, dependencies, risks, rollout/rollback considerations, and executable microtasks before implementation.
- Preserve hard boundaries: the literal request remains the minimum deliverable; inferred intent cannot override explicit exclusions, permissions, safety constraints, approved architecture, or user-owned decisions.
- Align generated adapters and harness-facing guidance by editing canonical sources first and regenerating rather than hand-editing generated files.
- Add validation coverage for doctrine presence, cross-file consistency, generated-output freshness, and examples that distinguish useful intent completion from unauthorized scope expansion.

## Capabilities

### New Capabilities

- `intent-complete-delivery`: Defines how agents infer, bound, implement, and verify the user's desired outcome in addition to the literal request.
- `context-hydrated-openspec-planning`: Defines proportionate context hydration and the conversion of material outcomes into complete OpenSpec capabilities and implementation-ready microtasks.

### Modified Capabilities

None. The repository has no existing OpenSpec capability specifications.

## Impact

- Canonical guidance: `CLAUDE.md`, `AGENTSKILLS.md`, `_kernel/standards.md`, `01-operating-system/SKILL.md`, and relevant goal, architecture, build, verification, preference, and independent-idea skills.
- Canonical rules: predictive completeness, OpenSpec governance, context management, recommendation integration, feature expansion, autonomy, and verification.
- Routing and packaging: `_router.md`, applicable pack manifests, generated `.agents/skills/` adapters, and harness manifests as determined during apply.
- Validation: doctrine-specific tests plus the repository's router, route-health, generator, package-closure, skill, and pack validation suites.
- No external APIs, production systems, credentials, paid services, or user data are changed by this doctrine update.
