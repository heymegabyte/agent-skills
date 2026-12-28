## Purpose

Help reviewers verify brand consistency, accessible social links and publication permissions against measured evidence.

## ADDED Requirements

### Requirement: Evidence for brand and content decisions

The brand guide SHALL distinguish project thresholds from external standards and require evidence for every applicable rebuild and publishing check.

#### Scenario: Missing proof

- **WHEN** a source asset lacks permission or analytics fires before an allowed choice
- **THEN** the reviewer blocks the affected release and records the failing evidence.

#### Scenario: Rebuild evidence

- **WHEN** source and rendered palettes differ
- **THEN** the reviewer checks measured colors against their roles and records the decision in the brand diff.

### Requirement: Social link states

The social guide SHALL preserve approved artwork, verify contextual link names and provide measured examples for keyboard and pointer states.

#### Scenario: Unsupported variant

- **WHEN** no approved mark suits the surface
- **THEN** the reviewer selects a permitted backing or a verified text link.

#### Scenario: Insufficient contrast

- **WHEN** the foreground disappears on a dark background
- **THEN** the offline comparison rejects the pairing even if a platform supplied the foreground.
