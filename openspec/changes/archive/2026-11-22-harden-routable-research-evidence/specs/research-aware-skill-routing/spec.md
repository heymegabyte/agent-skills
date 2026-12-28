# research-aware-skill-routing Delta Specification

## MODIFIED Requirements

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
