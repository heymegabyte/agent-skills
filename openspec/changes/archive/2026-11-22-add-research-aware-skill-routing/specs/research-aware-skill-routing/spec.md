# research-aware-skill-routing Delta Specification

## ADDED Requirements

### Requirement: Deterministic research decision

Hydration SHALL classify a prompt as `none`, `refresh`, or `required` using freshness, stakes, provider/licensing/recommendation/architecture signals, repository evidence, and bounded budgets. Small stable tasks MUST avoid unnecessary research.

#### Scenario: Stable local edit

- **WHEN** a focused task is fully supported by current repository evidence
- **THEN** hydration records `none` with reasons and no durable research request

#### Scenario: Unstable provider decision

- **WHEN** a provider, license, price, limit, security, or architectural decision lacks fresh evidence
- **THEN** hydration records `required` or `refresh` before implementation decisions

### Requirement: Validated routable evidence

Post-research routing SHALL accept only a versioned, integrity-checked, tenant-safe artifact preserving source versions/dates, citations, confidence, contradictions, unresolved questions, readiness, routing tags, and budget status.

#### Scenario: Tampered or stale artifact

- **WHEN** integrity, scope, freshness, or required citation metadata fails validation
- **THEN** the router rejects the artifact and does not represent it as verified context

### Requirement: Bounded two-pass routing

The canonical router SHALL support explicit initial and post-research passes, maintain deterministic triggers/fingerprints/dependencies and token budgets, and attach only relevant evidence IDs to each selected skill.

#### Scenario: Post-research reroute

- **WHEN** validated evidence introduces a relevant capability or dependency
- **THEN** the second pass deterministically updates selection and reports evidence IDs and reasons without loading the full report into every skill
