# research-aware-skill-routing Specification

## Purpose

Define deterministic, bounded, and tenant-safe prompt research classification and two-pass skill routing so fresh cited evidence can refine selected skills without exposing full untrusted reports or requiring a network model call in synchronous hooks.

## Requirements

### Requirement: Deterministic research decision

Hydration SHALL classify a prompt as `none`, `refresh`, or `required` using freshness, stakes, provider/licensing/recommendation/architecture signals, repository evidence, and bounded budgets. Small stable tasks MUST avoid unnecessary research.

#### Scenario: Stable local edit

- **WHEN** a focused task is fully supported by current repository evidence
- **THEN** hydration records `none` with reasons and no durable research request

#### Scenario: Unstable provider decision

- **WHEN** a provider, license, price, limit, security, or architectural decision lacks fresh evidence
- **THEN** hydration records `required` or `refresh` before implementation decisions

### Requirement: Validated routable evidence

Post-research routing SHALL accept only a versioned, integrity-checked, tenant-and-environment-safe artifact preserving valid source versions/dates, nonempty citations, bounded confidence, valid contradiction references, unresolved questions, readiness, routing tags, and budget status. Nested evidence SHALL be structurally validated before any item can influence selection.

#### Scenario: Tampered or stale artifact

- **WHEN** integrity, scope, freshness, or required citation metadata fails validation
- **THEN** the router rejects the artifact and does not represent it as verified context

#### Scenario: Rehashed malformed artifact

- **WHEN** an artifact has a valid outer digest but malformed nested citations, dates, confidence, identifiers, references, or budget state
- **THEN** the router rejects the artifact before selecting or attaching evidence

#### Scenario: Cross-environment artifact

- **WHEN** an artifact belongs to the expected tenant but a different environment
- **THEN** post-research routing fails closed

#### Scenario: Routing tags without executable prose

- **WHEN** valid evidence carries a routing tag matching an installed skill identifier
- **THEN** the second pass may select that skill while treating summaries and cited content only as inert data

### Requirement: Bounded two-pass routing

The canonical router SHALL support explicit initial and post-research passes, maintain deterministic triggers/fingerprints/dependencies and token budgets, and attach only relevant evidence IDs to each selected skill.

#### Scenario: Post-research reroute

- **WHEN** validated evidence introduces a relevant capability or dependency
- **THEN** the second pass deterministically updates selection and reports evidence IDs and reasons without loading the full report into every skill
