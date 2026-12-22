## Purpose

Keep operational authority explicit and require evidence specific to each review, release or incident.

## ADDED Requirements

### Requirement: Preserve operating boundaries

Profiles SHALL distinguish read-only review from approved changes and identify missing verification.

#### Scenario: A dependency or control lacks evidence

- **WHEN** a reviewer cannot establish applicability
- **THEN** the reviewer identifies missing evidence without running commands, editing files or asserting a clean result

#### Scenario: A release fails an acceptance check

- **WHEN** a release lacks sufficient evidence or a compatible recovery target
- **THEN** the release owner holds promotion and identifies the unresolved gate

#### Scenario: An incident affects live traffic

- **WHEN** a service degrades
- **THEN** the incident owner verifies impact, authority and recovery compatibility before mitigation and records independent recovery evidence
