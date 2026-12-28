# Tasks

## 1. Shared execution contracts and secret hygiene

- [x] 1.1 Add versioned schemas and TypeScript types for execution identity, outcomes, authority, budget reservations, trace fields, recovery state, evaluation records, and doctor statuses; verify schema fixtures and type checks pass.
- [x] 1.2 Add allowlist-based telemetry serialization and secret/content redaction; verify tests reject credentials, raw prompts, tool arguments, and private response bodies.
- [x] 1.3 Remove embedded OpenClaw credentials from fleet synchronization and resolve them through the approved secret boundary; verify static secret scanning and a credential-free dry run pass.
- [x] 1.4 Document the shared contract and credential boundary in control-plane operations docs; verify every documented command runs in non-mutating help or dry-run mode.

## 2. Authoritative Paperclip reconciliation

- [x] 2.1 Refactor OpenSpec/Paperclip synchronization around stable origin, correlation, and idempotency identities with a plan/apply/receipt interface; verify duplicate input produces one logical mutation.
- [x] 2.2 Add Paperclip-authoritative lifecycle and assignment conflict handling while accepting external evidence and requested transitions; verify conflict fixtures preserve authority and emit reconciliation findings.
- [x] 2.3 Add explicit succeeded, failed, cancelled, blocked, and dead-lettered terminal-state handling with accounting status; verify abandoned execution fixtures cannot remain silently pending.
- [x] 2.4 Update Paperclip synchronization documentation and fixture examples; verify dry-run output is sanitized and deterministic.

## 3. Paperclip upgrade lane

- [x] 3.1 Implement a staged Paperclip upgrade command that inventories versions, checks backup freshness, restores scratch data, runs migrations and API/sync/accounting smoke tests, and emits a promotion/rollback receipt; verify with a local fixture adapter.
- [x] 3.2 Add host-safe preflight and rollback documentation for the Ubuntu Paperclip runtime without embedding credentials or assuming a target version; verify shell syntax and dry-run behavior.
- [x] 3.3 Rehearse the current-to-target upgrade on the host when access and a fresh recoverable backup are available; verify the receipt or record BLOCKED/UNVERIFIED with exact sanitized evidence rather than promoting.

## 4. Hierarchical economics

- [x] 4.1 Implement company, project, and agent budget-policy evaluation using the most restrictive allowance; verify soft-warning and hard-stop boundary tests.
- [x] 4.2 Implement idempotent reserve, settle, and release transitions with exact decimal cost representation; verify concurrency and cancellation fixtures cannot double-spend or leak reservations.
- [x] 4.3 Implement pending and unpriced usage reconciliation with conservative exposure and accounting-health status; verify stale/unknown pricing fixtures block according to policy.
- [x] 4.4 Map canonical fleet monthly budgets into Paperclip policy without overwriting explicit live policy; verify the synchronization plan exposes every proposed budget change before apply.

## 5. Event-driven execution

- [x] 5.1 Add a durable normalized event inbox for assignment, comment, approval, dependency, deadline, failure, and cancellation events; verify schema, deduplication, and replay tests.
- [x] 5.2 Add leased dispatch, compatible-event coalescing, authority/budget/circuit evaluation, and target-agent wake delivery; verify retries create no duplicate logical execution.
- [x] 5.3 Add a low-frequency supervisory reconciliation heartbeat with no-op suppression and explicit cost/cadence policy; verify idle supervision launches no downstream agent.
- [x] 5.4 Document event sources, wake rules, suppression reasons, and operational replay; verify examples against fixtures.

## 6. End-to-end observability

- [x] 6.1 Propagate the common execution envelope through Paperclip sync, the OpenClaw fleet backend, provider launcher reports, GitHub/source evidence, and deployment receipts where available; verify one fixture traverses the full graph.
- [x] 6.2 Add OpenTelemetry-compatible span/event mapping with bounded exporter timeout, circuit breaking, and local receipt fallback; verify collector outage does not fail execution.
- [x] 6.3 Add trace-schema and redaction conformance checks to CI validation; verify malformed identity and sensitive fields fail deterministically.
- [x] 6.4 Document trace lookup and privacy/retention expectations; verify no example contains real identifiers or secrets.

## 7. Continuous control-plane assurance

- [x] 7.1 Implement composable read-only probes for Paperclip API/version/accounting/budgets, OpenClaw health/config, approved secret presence, runner health, backup evidence, synchronization drift, event dispatch, recovery controls, and provenance; verify each probe has PASS and non-PASS fixtures.
- [x] 7.2 Implement the estate doctor JSON artifact, integrity digest, terminal summary, freshness policy, deduplicated findings, and PASS/FAIL/SKIP/BLOCKED/UNVERIFIED semantics; verify deterministic snapshots.
- [x] 7.3 Wire existing skills/plugin doctors into the estate doctor without changing their focused behavior; verify failures retain their original sanitized evidence.
- [x] 7.4 Add a safe scheduled invocation template and operations guide, without creating or changing a live schedule; verify it runs read-only against fixtures and records the intended Paperclip corrective issue plan.

## 8. Executable recovery controls

- [x] 8.1 Consolidate PACE routing, retry budgets, deadlines, and circuit-breaker state behind the shared execution contract; verify primary failure selects only authorized alternates.
- [x] 8.2 Propagate cancellation and checkpoint references through parent/child OpenClaw and provider processes; verify child termination and reservation closure within the configured grace period.
- [x] 8.3 Add dead-letter records with safe replay identities and deduplicated Paperclip corrective-work creation; verify exhausted work is never blindly retried.
- [x] 8.4 Add non-destructive recovery-exercise fixtures and runbooks for database restore, gateway loss, provider outage, runner loss, and credential unavailability; verify every exercise produces measurable objectives and evidence.

## 9. Autonomous mission expansion policy

- [x] 9.1 Revise canonical autonomy rules to prioritize committed outcomes, AI-resolved reversible choices, and evidence-bounded moderate adjacent expansion while retaining narrow irreversible-action gates; verify policy lint finds no contradictory routine approval checkpoint.
- [x] 9.2 Update canonical agent profiles, system-prompt sources, and runtime config templates to consume the shared autonomy policy instead of duplicating divergent slogans; verify generated projections contain the same decision semantics.
- [x] 9.3 Add autonomy decision fixtures covering safe choice, moderate expansion, speculative expansion rejection, budget/deadline stop, and credential/destructive gates; verify deterministic classification.
- [x] 9.4 Regenerate supported harness outputs from canonical sources and run repository validators; verify no hand-edited generated adapter is required.

## 10. Outcome evaluations and operational baseline

- [x] 10.1 Implement the versioned outcome record and deterministic scorecard for acceptance, defects, rollbacks, rework, cycle time, exact cost, safety, and recovery; verify mixed-version data is not aggregated incorrectly.
- [x] 10.2 Implement evidence thresholds and regression policy for agent, skill, model, provider, and prompt-policy promotion; verify insufficient samples remain experimental.
- [x] 10.3 Link material regressions and failed recovery objectives to deduplicated Paperclip corrective work; verify repeated evaluation of the same finding creates one issue.
- [x] 10.4 Produce a sanitized baseline evaluation and estate-doctor artifact from available fixture and live read-only evidence; verify unknown live state remains UNVERIFIED rather than PASS.

## 11. Integrated validation and canary rollout

- [x] 11.1 Run the repository's focused unit, type, route-health, generator, package-closure, skill, and pack validation suites; repair in-scope regressions and preserve unrelated pre-existing failures distinctly.
- [x] 11.2 Run an end-to-end fixture canary from OpenSpec synchronization through Paperclip authority, budget reservation, event wake, OpenClaw execution, trace receipt, terminal state, and evaluation; verify all identities and accounting close.
- [x] 11.3 Run one live read-only control-plane doctor and, when host authority and prerequisites are available, one explicitly bounded canary project rollout; verify receipts and retain shadow-mode rollback.
- [x] 11.4 Update architecture, runtime, fleet, and machine operations documentation with observed final behavior and rollback; verify docs match commands and current versions.

## 12. Universal tool authority and earned trust

- [x] 12.1 Add Paperclip Tool Gateway profile/policy synchronization for MCP and connected services with default-deny scoped bindings; verify allow, deny, rate-limit, and argument-condition fixtures.
- [x] 12.2 Add policy simulation and historical replay with no side effects; verify changed decisions and canonical argument hashes are reported deterministically.
- [x] 12.3 Add run-bound JIT secret aliases and audited value access without launch-time bulk injection; verify expired and low-trust runs cannot read values.
- [x] 12.4 Add expiring autonomous trust promotion and automatic revocation on schema drift, anomaly, SLO burn, or regression; verify trust never widens beyond the proven envelope.

## 13. Durable events and autonomous admission

- [x] 13.1 Implement a transactional outbox/inbox contract with leases, idempotency, coalescing, replay, and terminal acknowledgement; verify mutation/wake crash boundaries lose or duplicate no logical work.
- [x] 13.2 Implement priority/value/risk/cost/dependency/capacity/deadline admission scoring and company/project/agent/provider/repository WIP limits; verify committed outcomes displace optional frontier work.
- [x] 13.3 Implement SLO- and incident-aware concurrency reduction and scope-expansion suppression; verify error-budget burn prioritizes repair automatically.
- [x] 13.4 Document and test queue inspection, replay, cancellation, starvation prevention, and admission explanations.

## 14. Digital twin, evidence integrity, and provenance

- [x] 14.1 Implement sanitized digital-twin replay for authority, budget, routing, wake, and autonomy policies; verify replay produces counterfactual outcomes without external mutations.
- [x] 14.2 Implement startup capability negotiation across Paperclip, OpenClaw, Router, plugins, providers, models, schemas, and telemetry; verify unsupported behavior remains disabled and visible.
- [x] 14.3 Implement the content-addressed evidence graph and digest validation across intent, policy, skill, source, tests, cost, deployment, and evaluation; verify tampering revokes verified status.
- [x] 14.4 Implement property/model-based invariant tests for lifecycle, reservations, cancellation, failover, approval, and promotion; verify invalid transitions cannot be serialized.
- [x] 14.5 Add provenance attestations for releaseable plugins, policies, profiles, manifests, and upgrade plans where supported; verify activation policy checks signer, source, and digest.

## 15. Multi-model command chain and parallel fleet

- [x] 15.1 Encode the OpenCode-first routing policy for supported bounded units with approved launcher enforcement and independent verification; verify no paid OpenAI/Anthropic API fallback occurs.
- [x] 15.2 Implement independent Gemini, Codex, and Claude review packets and deterministic convergence for architecture, security, and ambiguous product decisions; verify disagreement produces evidence-based AI resolution.
- [x] 15.3 Enforce worker→specialist→domain officer→architect→CEO escalation and prohibit non-CEO communication to Brian; verify escalation fixtures route only genuine irreversible/external-authority decisions to the CEO.
- [x] 15.4 Implement collision-safe massive parallelism with DAG ownership, worktree isolation, file-surface collision checks, budgets, deadlines, cancellation, and one integration authority; verify overlapping edits serialize before mutation.
- [x] 15.5 Project the command-chain policy into Paperclip agents, OpenClaw/Router configs, canonical profiles, and harness prompts; verify every configured Gemini, Codex, Claude, and OpenCode agent has a healthy authorized route or explicit UNVERIFIED status.

## 16. Unified operational analytics

- [x] 16.1 Implement one versioned consent/classification/sampling/correlation event contract and destination adapters for Sentry, PostHog, GA, GTM, and Langfuse; verify schema and deduplication tests.
- [x] 16.2 Configure Sentry error/performance and Langfuse redacted agent tracing through existing approved credentials with bounded fail-open exporters; verify outage and redaction fixtures.
- [x] 16.3 Configure PostHog product/agent events and consent-gated GA/GTM public-web events without duplicating server and browser signals; verify consent-denied browsers transmit no analytics events.
- [x] 16.4 Add fleet SLOs, burn-rate evaluation, and one autonomous incident commander with deduplicated Paperclip incident/corrective work; verify threshold fixtures suppress duplicate repairs.
- [x] 16.5 Add analytics health, destination configuration, retention, sampling, and privacy checks to the estate doctor; verify missing credentials remain UNVERIFIED and never become hardcoded placeholders.

## 17. Theme.tools convergence and recursive improvement

- [x] 17.1 Inventory reusable control-plane status, evidence, budget, incident, trace, and evaluation UI primitives and define thin `theme.tools` integration contracts without duplicating consumer implementations; verify package/API boundaries.
- [x] 17.2 Implement approved reusable primitives in canonical `theme.tools`, consume them through thin adapters, and run its focused tests and visual/accessibility verification.
- [x] 17.3 Implement the confidence/value/novelty/reversibility/cost/verifiability improvement scorer and duplicate detector; verify speculative, repetitive, untestable, or budget-threatening waves stop.
- [x] 17.4 Run bounded improvement waves, integrating only recommendations above threshold and recording each as completed or rejected-with-evidence; verify the loop terminates at the configured confidence floor.
- [x] 17.5 Run cross-repository validation for `agent-skills`, `theme.tools`, Paperclip/OpenClaw configs, analytics contracts, and generated harnesses; preserve unrelated dirty work and report PASS, FAIL, BLOCKED, SKIP, and UNVERIFIED distinctly.

## Workflow follow-up

- Sync the completed delta specs into the main spec set after implementation verification.
- Archive the change after the project's review requirements are satisfied.
- Re-run the estate doctor and OpenSpec validation after archive.
