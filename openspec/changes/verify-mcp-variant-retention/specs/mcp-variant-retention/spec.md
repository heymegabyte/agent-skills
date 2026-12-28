## Purpose

Keep reviewed base servers available for regression comparisons while validating their relationship to canonical hardened implementations.

## ADDED Requirements

### Requirement: Evidence for paired variants

The audit SHALL report reviewed base servers separately when both variants have matching ordered names, correct registry relationships and three valid suites each.

#### Scenario: Reviewed targets remain available

- **WHEN** the repository inventory and source match the reviewed pairs
- **THEN** the audit lists both paths as regression targets and keeps the hardened server canonical

#### Scenario: Stale digest

- **WHEN** one variant has a contradictory digest
- **THEN** CI fails and the base remains available for review

#### Scenario: Unknown pair

- **WHEN** an unreviewed pair exists
- **THEN** the audit preserves the archival advisory
