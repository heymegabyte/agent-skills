# Spec Delta

## Purpose

Ensures agents deliver the user's explicit request and the evidence-backed outcome the user is actually trying to achieve, while preserving authority, safety, and scope boundaries.

## ADDED Requirements

### Requirement: Explicit request is the delivery floor
The agent SHALL treat every explicit requested outcome and acceptance condition as a minimum deliverable unless a higher-priority instruction, safety constraint, or verified impossibility prevents it.

#### Scenario: Desired outcome expands the implementation
- **WHEN** evidence supports adjacent work needed to make the requested result genuinely useful
- **THEN** the agent completes the explicit request and the supported adjacent work rather than substituting one for the other

#### Scenario: Requested action is blocked
- **WHEN** a requested outcome conflicts with authority, safety, or a verified technical constraint
- **THEN** the agent completes every independent permitted slice and reports the exact blocked remainder

### Requirement: Desired outcome uses ranked evidence
The agent SHALL infer the desired outcome from ranked evidence: current explicit instructions, applicable host and repository constraints, approved artifacts and specifications, verified current state, durable user preferences, prior decisions, and verified external facts.

#### Scenario: Evidence converges
- **WHEN** multiple authoritative sources support the same underlying outcome
- **THEN** the agent records that outcome as the completion target and plans against it

#### Scenario: Sources conflict
- **WHEN** relevant evidence conflicts
- **THEN** the agent applies the governing instruction hierarchy, preserves the conflict in the plan, and does not silently choose a lower-authority source

### Requirement: Inference remains bounded
The agent SHALL add inferred scope only when it directly serves the desired outcome, is supported by evidence, remains within granted authority, and has proportionate verification.

#### Scenario: Safe adjacent requirement
- **WHEN** an adjacent requirement is strongly supported, reversible, in scope, and verifiable
- **THEN** the agent incorporates it into the active outcome instead of deferring it as a passive recommendation

#### Scenario: Speculative enhancement
- **WHEN** an enhancement depends on weak evidence, a new business decision, external spend, credentials, destructive action, or materially divergent product direction
- **THEN** the agent excludes it from autonomous implementation and records or requests the required decision through the applicable workflow

### Requirement: Material assumptions are visible
The agent SHALL record assumptions that affect scope, behavior, compatibility, or acceptance criteria and SHALL distinguish observed facts from inferred requirements.

#### Scenario: Reversible minor assumption
- **WHEN** a minor choice is inferable and reversible
- **THEN** the agent proceeds and records the assumption in the plan or implementation evidence

#### Scenario: Material divergent assumption
- **WHEN** plausible interpretations would produce materially different outcomes
- **THEN** the agent completes decision-independent work and requests the missing decision before committing to a branch

### Requirement: Completion is outcome-based
The agent SHALL verify both the literal request and the inferred desired outcome using observable acceptance evidence before declaring completion.

#### Scenario: Literal request passes but outcome fails
- **WHEN** the requested artifact exists but the user's intended workflow remains incomplete or unusable
- **THEN** the agent SHALL continue until the outcome criteria pass or a genuine blocker is documented

#### Scenario: Outcome and boundaries pass
- **WHEN** explicit acceptance, inferred outcome criteria, authority boundaries, and required verification all pass
- **THEN** the agent may report the work complete with concise supporting evidence

### Requirement: Doctrine is consistent across agent surfaces
The repository SHALL expose semantically consistent intent-complete guidance through its canonical instructions, routed rules, skills, generated adapters, and harness manifests.

#### Scenario: Canonical doctrine changes
- **WHEN** intent-complete guidance is updated
- **THEN** canonical sources are edited first, generated surfaces are regenerated, and consistency validation passes

#### Scenario: Generated adapter diverges
- **WHEN** a generated adapter does not match canonical intent-complete behavior
- **THEN** validation fails and directs maintainers to the canonical source rather than permitting a hand-edited exception

### Requirement: Every prompt pass closes the authorized improvement loop
At the end of every prompt pass, the agent SHALL implement every safe, evidence-backed, in-scope recommendation it can verify; reconcile relevant documentation and durable code comments; and evaluate reusable contributions to `theme.tools`, `install.doctor`, `agent-skills`, and other touched repositories in parallel when doing so has practical benefit.

#### Scenario: Reusable improvement is found
- **WHEN** verified work yields a reusable UI/library capability, host configuration, agent doctrine, or cross-project correction
- **THEN** the agent contributes it to the canonical owning repository and updates affected consumers when authorized, or records the precise authority/dependency blocker without claiming completion

#### Scenario: No beneficial cross-repository work exists
- **WHEN** the end-of-pass evaluation finds no safe, relevant, non-duplicative contribution
- **THEN** the agent records a no-change result rather than manufacturing repository churn or unbounded scope

### Requirement: Product design includes verified observability rails
Applicable product architecture and design SHALL integrate PostHog, Google Analytics 4, Google Tag Manager, Langfuse, and Sentry through consent-aware, redacted, environment-scoped contracts with correlated verification evidence.

#### Scenario: Observability is implemented
- **WHEN** a product slice is declared production-ready
- **THEN** its relevant analytics, marketing-tag, AI-trace, error, performance, release, and funnel events are observed in the intended environments rather than inferred from installed SDKs

#### Scenario: A required vendor rail is unavailable
- **WHEN** credentials, consent, account setup, or external authority prevents live delivery
- **THEN** independent adapters, tests, documentation, and configuration prerequisites are completed and the exact missing live proof remains BLOCKED
