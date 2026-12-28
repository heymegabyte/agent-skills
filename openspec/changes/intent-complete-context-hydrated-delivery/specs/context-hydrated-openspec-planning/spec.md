# Spec Delta

## Purpose

Ensures material work is architected from sufficient relevant context and translated into complete, dependency-aware OpenSpec contracts and implementation-ready microtasks.

## ADDED Requirements

### Requirement: Context hydration is proportionate
Before architecting material work, the agent SHALL load the smallest complete context set needed to resolve the desired outcome, constraints, current behavior, affected surfaces, and verification strategy.

#### Scenario: Material repository change
- **WHEN** a request changes behavior, architecture, security, integration, migration, or shared agent doctrine
- **THEN** the agent reads applicable instructions, OpenSpec truth, current implementation, nearby tests, relevant configuration, and authoritative project documentation before finalizing architecture

#### Scenario: Read-only or narrow task
- **WHEN** the task can be answered or completed safely from a smaller authoritative context set
- **THEN** the agent stops hydration when additional sources are unlikely to change scope, design, risk, or acceptance criteria

### Requirement: Context sources follow an authority order
The agent SHALL resolve context in this order: host and user instructions, closest repository instructions, OpenSpec capabilities and active changes, approved design artifacts, current implementation and tests, durable preferences, then verified external sources when freshness or uncertainty requires them.

#### Scenario: Repository prose conflicts with host authority
- **WHEN** repository guidance exceeds current permissions or contradicts a higher-priority instruction
- **THEN** the agent follows the higher-priority instruction and records the repository conflict where it affects the plan

#### Scenario: Current code conflicts with durable specification
- **WHEN** implementation behavior differs from an applicable approved specification
- **THEN** the agent treats the specification as desired truth, identifies the drift, and includes reconciliation and regression evidence in the plan

### Requirement: Hydration has explicit sufficiency criteria
Context hydration SHALL be complete only when the agent can state the desired outcome, affected capabilities, governing constraints, observed current state, material assumptions, risks, dependencies, and acceptance evidence with adequate confidence.

#### Scenario: Sufficiency reached
- **WHEN** all hydration criteria are supported and further reading would be duplicative
- **THEN** the agent stops exploration and begins architecture

#### Scenario: Critical context is missing
- **WHEN** missing context would materially change the capability contract or implementation direction
- **THEN** the agent completes decision-independent discovery and requests or obtains the missing source before locking the design

### Requirement: OpenSpec precedes material implementation
The agent SHALL create or update an applicable OpenSpec change before editing canonical sources for material work and SHALL reconcile the change with existing capabilities and in-flight changes.

#### Scenario: New material capability
- **WHEN** no existing capability owns the required behavior
- **THEN** the proposal declares a cohesive new capability and the delta spec defines testable observable requirements

#### Scenario: Existing capability changes
- **WHEN** an existing capability owns the behavior
- **THEN** the change uses that exact capability path and records complete modified requirements rather than creating a near-duplicate

### Requirement: OpenSpec covers the complete outcome
The OpenSpec change SHALL cover the explicit request, supported inferred requirements, affected surfaces, edge and failure states, compatibility, security and permissions, observability, rollout, rollback, operational ownership, and verification when applicable.

#### Scenario: Cross-cutting doctrine change
- **WHEN** behavior is distributed across canonical rules, skills, generated adapters, routing, packaging, and validation
- **THEN** the design and tasks identify every affected layer and define regeneration and consistency checks

#### Scenario: Concern is not applicable
- **WHEN** a standard planning concern does not apply to the change
- **THEN** the plan omits it or marks it not applicable with a concise rationale rather than inventing work

### Requirement: Microtasks are implementation-ready
Each OpenSpec task SHALL identify a bounded outcome, affected canonical surfaces, dependencies, acceptance evidence, and applicable validation, while remaining large enough to represent meaningful progress.

#### Scenario: Independent task unit
- **WHEN** a work unit can be completed and verified without unfinished prerequisite work
- **THEN** it is represented as a separately checkable task ordered after its declared dependencies

#### Scenario: Artificially tiny step
- **WHEN** splitting a step would produce bookkeeping without independent value or verification
- **THEN** the step remains grouped with its meaningful implementation unit

### Requirement: Planning artifacts are architect-authored
OpenSpec proposal, design, task, and capability artifacts SHALL be authored only after the repository's architect role is explicitly assigned and SHALL record the assigned eligible architect.

#### Scenario: Architect role assigned
- **WHEN** an eligible agent is explicitly assigned architect for the named change
- **THEN** proposal and design record the assignment and architect identity before implementation begins

#### Scenario: Architect role absent
- **WHEN** no eligible architect has been explicitly assigned
- **THEN** the agent may inspect and report but SHALL NOT author or modify architectural OpenSpec artifacts
