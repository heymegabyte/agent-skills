# Design

**Architect Role:** assigned
**Architect:** codex

## Context

See `proposal.md` for motivation. The repository already contains Paperclip synchronization, fleet projection, an OpenClaw CLI backend, PACE and circuit-breaker utilities, multiple doctors, evaluation doctrine, and extensive autonomy policy. These pieces are not joined by one contract: identifiers and terminal states vary, cost reservation is incomplete, existing doctors do not produce an estate-level readiness artifact, and some runtime configuration is embedded directly in synchronization code. Paperclip runs on the trusted Ubuntu control-plane host and is reached locally; OpenClaw delegates to subscription CLIs and brokered DeepSeek under the existing provider policy.

## Goals / Non-Goals

**Goals:**

- Convert existing components into a typed, testable control plane rather than adding a parallel orchestrator.
- Make Paperclip state authoritative while treating OpenSpec, GitHub, OpenClaw, and deployments as projections and evidence sources.
- Preserve autonomous completion and allow moderate evidence-backed expansion without broadening irreversible authority.
- Keep all secrets out of source, telemetry, receipts, and command output.
- Provide dry-run/local fixtures for every integration and host-safe rollout commands for the Ubuntu runtime.
- Make routine execution increasingly autonomous through earned trust, AI-only escalation, and confidence-bounded improvement rounds.
- Converge OpenCode, Gemini, Codex, and Claude without silently substituting paid API inference for approved subscription/provider rails.
- Join operational, product, web, and agent telemetry without leaking content or violating consent.

**Non-Goals:**

- OpenClaw sandbox or trust-boundary redesign.
- GitHub runner lifecycle changes.
- Deployment transactionality, auth canaries, context-footprint redesign, or generated-adapter closure.
- Replacing Paperclip, OpenClaw, GitHub Actions, OpenSpec, or provider subscription CLIs.
- Automatically rotating credentials, spending money, changing billing, or exercising destructive production recovery.

## Decisions

### 1. Introduce a shared execution envelope and adapter boundary

Create a versioned control-plane contract containing stable IDs, causation, idempotency, authority scope, budget reservation, timing, outcome, source revision, deployment evidence, and redaction classification. Paperclip, OpenSpec/GitHub synchronization, OpenClaw, provider launchers, and doctors consume this contract through adapters.

This is preferred over point-to-point mappings because pairwise transformations permit identifier drift and make end-to-end reconciliation untestable. The envelope remains provider-neutral and maps to OpenTelemetry fields rather than requiring one telemetry vendor.

### 2. Reconcile toward Paperclip with immutable origin keys

Synchronization derives a stable origin key from repository, change/work identifier, and environment. Reconciliation reads both sides, plans mutations, applies idempotently, and writes a receipt. Paperclip owns lifecycle and assignment state; external systems contribute evidence and requested transitions. Conflicts become visible records rather than last-write-wins updates.

This extends `bin/openspec-paperclip-sync.ts` instead of introducing a second sync service. A local state/fixture adapter supports deterministic tests and dry runs; the host adapter uses the Paperclip API.

### 3. Use reservations as the atomic economics primitive

Before billable provider work, the runner creates an idempotent reservation against company, project, and agent limits. Completion settles exact priced usage; cancellation or pre-provider failure releases it; unknown pricing becomes conservative exposure. The applicable hard limit is the minimum remaining allowance across scopes.

This is preferred over post-hoc cost logging because post-hoc accounting cannot prevent overspend during concurrency. Existing monthly agent budgets in fleet definitions seed policy but do not replace Paperclip budget state.

### 4. Use an event inbox with deduplication and coalescing

Paperclip and integration adapters normalize assignment, comment, approval, dependency, deadline, failure, and cancellation events into a durable inbox. A dispatcher claims events by lease, coalesces compatible work, evaluates authority/budget/circuit state, and wakes the target agent. A low-frequency supervisor reconciles stale work and suppresses no-op downstream launches.

This is preferred over frequent agent heartbeats because it reduces latency and cost while retaining a recovery backstop.

### 5. Extend the existing OpenClaw fleet plugin and runtime utilities

The OpenClaw backend receives the execution envelope through a sanitized file or stdin contract, propagates deadlines and cancellation, and reports terminal outcomes. Existing PACE and circuit-breaker modules become the shared policy engine. Recovery state includes bounded attempts, next eligible time, checkpoint reference, route history, and dead-letter reason.

No fallback may cross the provider-policy boundary: internal OpenAI/Anthropic work remains subscription CLI only, and DeepSeek remains behind the approved launcher. Recovery changes route, not authority.

### 6. Build one composable control-plane doctor

Add a new estate doctor that invokes small probes and returns PASS, FAIL, SKIP, BLOCKED, or UNVERIFIED with sanitized evidence. Checks include Paperclip version/API/accounting/budgets, OpenClaw health/security/config, event dispatcher, runners, approved secret presence, backup freshness/restore evidence, sync drift, circuit/dead-letter health, trace export degradation, and source/deployment provenance. Output is canonical JSON with an integrity digest plus a concise terminal view.

Existing `bin/doctor.mjs` and `control-plane/skills-doctor.py` remain focused and become probe inputs rather than being replaced.

### 7. Remove embedded runtime credentials before expanding automation

Runtime tokens and API keys resolve only through the approved secret helper or process environment populated by that helper. Synchronizers validate presence without printing values. Static checks reject credential-shaped literals in runtime configuration. The currently embedded OpenClaw token is removed during apply; rotation is reported as BLOCKED until an authorized operator performs it, because rotation changes live credential state.

### 8. Encode autonomy as a decision policy, not an unlimited permission slogan

Canonical autonomy rules define: committed outcome first; autonomous resolution of reversible in-scope choices; moderate adjacent expansion when value, compatibility, effort, and verification satisfy thresholds; stop expansion on weak evidence, threatened budget/deadline, or higher-priority displacement. Existing gates remain for destructive data, vendor credentials, rotation, billing, legal commitments, mass communication, and materially harmful production/security changes.

Canonical sources are edited first, then repository generators project the policy into agent profiles and harness prompts. Conflicting language that equates autonomy with unrestricted authority is normalized to bounded mission command.

### 9. Evaluate with joined offline and operational evidence

Add a versioned outcome schema and deterministic scorecard generator. It joins execution receipts, accepted/rejected outcomes, defect and rollback evidence, human rework, timing, exact cost, security findings, and recovery exercises. Promotion policy requires minimum evidence and regression thresholds; failures create deduplicated Paperclip corrective issues.

Model judging remains optional and secondary to deterministic and production evidence. Raw private content is not copied into evaluation records.

### 10. Upgrade Paperclip through a host-side staged lane

The upgrade command discovers the installed/current and pinned target versions, confirms backup freshness, restores into scratch, applies migrations there, runs API/sync/accounting smoke tests, and emits a promotion plan. Production promotion requires the same artifact digest and captures rollback commands and version/data references. The command does not invent a target version or bypass a failed rehearsal.

### 11. Put every external action behind Paperclip Tool Gateway

Paperclip profiles and policies become the decision point for MCP and connected-service calls. Default-deny profiles are bound at company, project, issue, routine, agent, and gateway scopes. The system dry-runs new policies, records schema/version hashes, issues run-bound least-authority grants, and promotes repeated safe argument envelopes into expiring trust rules. Schema drift, anomalous outcomes, regression findings, or SLO burn revoke trust automatically.

### 12. Add transactional outbox/inbox and autonomous admission

Ledger mutations and durable outbox entries commit together. Consumers claim idempotent inbox entries under leases and coalesce compatible events. An admission controller ranks work by priority, expected value, urgency, dependencies, risk, estimated cost, capacity, and deadline while enforcing company/project/agent WIP limits. The controller favors finishing admitted work over spawning new frontier work.

### 13. Rehearse policy and runtime changes in a digital twin

Sanitized historical envelopes and fixtures replay through proposed authority, budget, routing, wake, and autonomy policies. Replay reports counterfactual calls, costs, assignments, blocks, and escalations without side effects. Capability negotiation discovers exact Paperclip, OpenClaw, Router, provider, plugin, schema, and telemetry support before enabling a feature.

### 14. Use an AI command chain with CEO-only human escalation

Routine escalation follows worker to specialist critic to domain officer to architect to CEO. Each stage must contribute new evidence or a distinct decision, and deterministic quorum rules prevent circular debate. Only the CEO may contact Brian, and only for a decision that cannot be made safely under existing authority. OpenCode handles suitable high-volume implementation; Gemini, Codex, and Claude independently review architecture, security, and ambiguous product choices before deterministic convergence.

### 15. Make evidence and runtime policy tamper-evident

Receipts form a content-addressed graph linking intent, policy, prompt/skill, model/provider, source, test, cost, deployment, and evaluation identities. Releaseable plugins, policy bundles, profiles, manifests, and upgrade plans receive provenance attestations. Critical lifecycle, reservation, cancellation, failover, approval, and promotion paths are explicit state machines with property-based invariant tests.

### 16. Join analytics behind one privacy contract

An allowlisted event envelope fans out to Sentry for failures and performance, PostHog for product/agent behavior, GA/GTM for consented public-web measurement, and Langfuse for redacted AI traces. Server and browser collection remain distinct. Consent, sampling, retention, environment, release, trace/run IDs, and data classification travel with every event. Exporters use bounded queues, timeouts, circuit breakers, and local degradation receipts.

### 17. Run confidence-bounded recursive improvement

After each verified wave, the evaluator proposes adjacent improvements and scores evidence strength, expected value, novelty, reversibility, cost, verification quality, and displacement risk. The next wave runs only when confidence and value exceed configured thresholds and budgets remain healthy. Near-duplicates, speculative ideas, and untestable work terminate the loop. Fleet SLO burn or incident state narrows expansion automatically.

## Risks / Trade-offs

- **[Paperclip API drift]** → Pin supported API/version ranges, contract-test fixtures, and block promotion on incompatible responses.
- **[Split-brain during migration]** → Begin in shadow reconciliation mode, compare receipts, then enable authoritative writes per project.
- **[Concurrent budget race]** → Use Paperclip reservations/idempotency and pessimistic exposure for uncertain usage.
- **[Event loss or duplication]** → Durable inbox, leases, idempotency keys, reconciliation heartbeat, and dead-letter visibility.
- **[Telemetry leakage]** → Allowlisted envelope fields, classification, pre-export redaction, bounded retention, and secret-pattern tests.
- **[Autonomous scope creep]** → Explicit expansion score, hard budget/deadline bounds, committed-outcome priority, and auditable expansion reasons.
- **[Doctor becomes noisy]** → Typed statuses, freshness windows, deduplicated findings, and separation of FAIL from UNVERIFIED.
- **[Credential removal breaks fleet sync]** → Preflight approved secret availability and test a dry-run adapter before host rollout; never retain a plaintext fallback.
- **[Autonomous trust expands too broadly]** → Scope trust to exact tool/schema/arguments/actor/context, expire it, and revoke on drift or regression.
- **[Parallel agents conflict]** → Use isolated worktrees, declared ownership, DAG dependencies, collision detection, and one integration authority.
- **[Analytics duplicates or leaks data]** → Central event IDs, consent gates, allowlisted fields, destination-specific schemas, and exporter contract tests.
- **[Recursive improvement never stops]** → Confidence/value/novelty thresholds, WIP and budget caps, SLO-aware throttling, and duplicate detection.
- **[Large cross-cutting rollout]** → Land contracts and fixtures first, then shadow mode, then one canary project, then fleet-wide enablement.

## Migration Plan

1. Land contracts, redaction, fixture adapters, and tests with no live mutation.
2. Remove embedded credentials and require approved secret resolution; run static secret scanning.
3. Add Paperclip reconciliation and budget logic in dry-run/shadow mode; compare against current state.
4. Add event inbox/dispatcher and OpenClaw propagation, retaining the supervisory reconciliation heartbeat.
5. Add the estate doctor and evaluation scorecards; establish baseline artifacts.
6. Rehearse the Paperclip upgrade against a fresh backup and scratch database; promote only after green evidence.
7. Enable one canary project, verify issue lifecycle, reservations, traces, recovery, and corrective-work creation.
8. Roll out project by project, with the ability to disable writes and return to shadow mode while retaining receipts.
9. Enable Tool Gateway policies, outbox/inbox, admission, simulation, capability negotiation, and evidence attestations in fixture and shadow modes.
10. Enable the OpenCode-first multi-model convergence rail and CEO-only escalation chain, then validate collision-free parallel execution.
11. Configure analytics exporters only from existing approved credentials, validate consent/redaction/deduplication, and leave unavailable destinations explicitly UNVERIFIED.
12. Run bounded recursive improvement rounds until the configured confidence threshold stops further expansion.
13. Regenerate and validate supported harness prompts after canonical autonomy-policy changes.

Rollback disables authoritative writes and event dispatch, returns synchronization to shadow/read-only mode, restores the prior Paperclip application version and database reference when an upgrade was promoted, and preserves receipts for diagnosis. Credential plaintext is never restored as part of rollback.
