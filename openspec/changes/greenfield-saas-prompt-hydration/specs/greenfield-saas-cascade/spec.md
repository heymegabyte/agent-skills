# Spec Delta

## Purpose

Turn product references into researched, testable user journeys while preserving product identity and recording unresolved gaps.

## ADDED Requirements

### Requirement: Reference products are functional briefs
A substantial product-clone request SHALL infer expected user journeys and ordinary supporting SaaS workflows while preserving edition, evidence and verification status.

#### Scenario: Notion-like product
- **WHEN** the reference product is Notion
- **THEN** research covers page editing, sharing, database views, sign-in email changes, invitation revocation, page moves and trash restoration

### Requirement: Research expands recursively
Each research result SHALL identify overlooked workflows, decisions and follow-up research, and the workflow SHALL deduplicate them into a durable owned inventory.

#### Scenario: Email-change discovery
- **WHEN** account-settings research discovers sign-in email changes
- **THEN** follow-ups cover confirmation, old-address notification, sessions, recovery, audit history and billing-contact effects

### Requirement: OpenSpec is generated at workflow resolution
Each workflow SHALL map to an observable canonical requirement and scenarios covering actors, permissions, entry points, actions, persisted and cross-surface effects, failures and recovery.

#### Scenario: Traceable requirement
- **WHEN** a workflow enters implementation
- **THEN** the trace links product goal, capability, workflow, requirement, scenario, golden-path test and verification evidence

### Requirement: Delivery closes browser-observed gaps
The default cascade SHALL continue research → specify → implement → verify → close gaps until every in-scope workflow has evidence or one precise blocker.

#### Scenario: Inert UI control
- **WHEN** browser verification finds a control without an observable persisted effect
- **THEN** the workflow queues or amends the owning OpenSpec requirement, adds a failing journey test, implements the correction and reruns the journey

#### Scenario: Gap review finds a missed workflow
- **WHEN** independent coverage review finds a concrete workflow absent from the inventory
- **THEN** it creates a targeted follow-up prompt with evidence, dependencies, owner and disposition
