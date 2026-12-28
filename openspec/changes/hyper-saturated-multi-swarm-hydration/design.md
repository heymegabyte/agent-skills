# Design: Evidence-Gated Context Saturation and Executable Multi-Swarm Delivery

> **Architect:** codex (collaborating with antigravity)
> **Architect Role:** assigned

## Context

The current implementation deterministically emits roster labels, research queries, consensus text, a generic task graph, and launcher command strings. It does not perform the research, invoke a heterogeneous conference, prove architect assignment, compile repository-specific OpenSpec artifacts, or execute the worker graph. Existing hooks are not universal and can fail open.

## Goals / Non-Goals

**Goals:**

- Make the full workflow executable, ordered, resumable, auditable, and fail closed.
- Saturate decisions with repository, shared-estate, primary-source, and competitive context before architecture.
- Reduce correlated model error with independent briefs, controlled participant entropy, recorded dissent, and cross-family verification.
- Compile complete OpenSpec contracts and execute validated dependency-safe work in isolated workers.
- Continue autonomously without routine confirmation while honoring external-authority and irreversible-action boundaries.

**Non-Goals:**

- Granting agents permission to spend, publish, message, alter accounts, expose credentials, or perform destructive operations.
- Treating a model label, mock response, planned command, or unexecuted research query as evidence.
- Allowing OpenCode/DeepSeek to author or approve architecture artifacts.

## Decisions

### 1. Persisted phase state machine

Every material run advances through `INTAKE -> ESTATE_INVENTORY -> RESEARCH -> SATURATION_GATE -> INDEPENDENT_BRIEFS -> HETEROGENEOUS_CONFERENCE -> ARCHITECTURE_FIXED_POINT -> ARCHITECT_ASSIGNMENT -> OPENSPEC_COMPILATION -> CONTRACT_FREEZE -> SWARM_EXECUTION -> INTEGRATION -> ADVERSARIAL_VERIFICATION -> COMPLETE`. Each transition emits a receipt bound to the run, prompt digest, source revision, provider/model identity, inputs, outputs, timestamps, and evidence digests. Failed or blocked phases cannot be skipped.

Alternative rejected: one-shot prompt expansion, because it cannot prove ordering, freshness, independent reasoning, or execution.

### 2. Evidence-led saturation

Inventory reads the applicable instructions, OpenSpec state, source, tests, deployment configuration, dependency graph, and related services including `theme.tools`, `ui.theme.tools`, and other declared estate dependencies. Research executes primary-source web queries and competitor/substitute analysis through approved browsing rails. Required evidence domains, freshness windows, citations, unresolved conflicts, and external blockers are schema validated before readiness.

Alternative rejected: canned queries or remembered facts, because they are not current evidence.

### 3. Independent heterogeneous briefs before conference

Claude, Codex, and Gemini receive the same saturated evidence bundle and produce independent structured briefs before seeing peer conclusions. A seeded selector adds domain specialists and, when risk, breadth, novelty, or disagreement crosses a threshold, a second eligible architect/challenger. Selection records the seed, candidate pool, expertise coverage, model-family coverage, and reason for every participant. Cross-critique preserves dissent and cannot manufacture consensus.

Alternative rejected: fixed rosters and unconstrained randomness. Fixed rosters correlate blind spots; unbounded randomness harms reproducibility.

### 4. Architecture fixed point and explicit authority

An architect eligible under one canonical policy—Claude, Codex, Gemini, or an approved Antigravity architect, never OpenCode—must have a change-bound assignment receipt. The architect iterates contracts, threats, failure modes, dependencies, shared ownership, migration, observability, rollback, and acceptance criteria until successive rounds produce no material unresolved design delta or the run records a precise blocker. A second architect is mandatory for high-risk security, auth, payment, destructive migration, or unresolved cross-model dissent.

Alternative rejected: checking an `Architect:` text label, because it does not prove assignment or authorship.

### 5. Repository-specific OpenSpec compiler and contract freeze

Only after the fixed point may the architect author or revise proposal, specs, design, and tasks. The compiler validates capability coverage, scenario testability, task-to-requirement traceability, dependency closure, file ownership, acceptance commands, provider suitability, and non-overlapping worktree scopes. The frozen contract digest becomes an execution prerequisite.

Alternative rejected: a generic fixed DAG, because repository paths, dependencies, and risks differ.

### 6. Executing swarm scheduler

The scheduler invokes approved subscription/brokered launchers, creates isolated worktrees and port leases, enforces dependency waves and ownership boundaries, captures correlated output, runs node acceptance commands, and only integrates verified nodes. OpenCode/DeepSeek receives suitable bounded research, inventory, tests, mechanical changes, routine implementation, and verification by default. Sensitive or ambiguous nodes stay with eligible frontier agents. Retries are bounded; failures preserve worktrees and receipts for recovery.

Alternative rejected: printing launcher commands, because planned execution is not execution.

### 7. Integration and adversarial verification

Integration checks changed-file ownership, conflicts, source identity, tests, generated artifacts, and evidence completeness. At least one model family that did not implement a material node performs adversarial review. Completion requires the exact integrated tree and contract digest to pass validation; mocks prove orchestration mechanics only, never live provider delivery.

### 8. Autonomous continuation with bounded authority

Repository-controlled prompts and skills instruct agents not to request routine confirmation for reversible, in-scope steps already authorized by the requested outcome. They must continue through research, planning, implementation, verification, documentation, and safe deployment rails. They pause only when new external authority is required or an action is paid, destructive, irreversible, credential/account affecting, externally communicative, or a materially divergent business choice.

Alternative rejected: unconditional “never ask,” because it would incorrectly broaden authority and violate host safety constraints.

## Risks / Trade-offs

- **Provider or browsing rail unavailable** -> record a phase blocker, finish independent prerequisites, and never substitute an unapproved paid route.
- **Research cost and latency** -> bound queries by decision relevance, deduplicate sources, cache by freshness window, and enforce budgets.
- **False diversity from multiple correlated prompts** -> require independent briefs, model-family receipts, dissent preservation, and cross-family review.
- **Concurrent work collisions** -> reserve explicit file scopes, validate overlaps before launch, and integrate centrally.
- **Dirty-tree loss** -> checkpoint through repository-approved recoverable workflows and never reset or blanket-stage.
- **Generated-adapter drift** -> edit canonical sources, regenerate deterministically, and verify no-copy/no-divergence gates.

## Migration Plan

1. Land schemas and behavioral tests using fake launchers and deterministic research fixtures.
2. Replace static hydration/quorum planning with the persisted state machine and receipts.
3. Add approved provider adapters, research execution, OpenSpec compilation, and worktree scheduling behind a fail-closed feature gate.
4. Update canonical rules, skills, prompts, hooks, and harness adapters; regenerate derived artifacts.
5. Run fault injection, provider preflights, repository validation, and two independent reviews.
6. Enable by default only after the exact integrated revision passes; retain the prior deterministic planner as a temporary rollback path clearly marked non-executing.

Rollback disables executable orchestration and restores the previous hook while preserving all run evidence and worktrees. It must never report a static plan as completed execution.
