## Purpose

Defines evidence strength and dependency-closed proof for policy, runtime, release, and adoption claims.

## ADDED Requirements

### Requirement: Unambiguous plugin update evidence

The plugin doctor SHALL reject malformed JSON, duplicate object fields and unsuccessful update indicators.

#### Scenario: Failure hidden by a valid timestamp

- **WHEN** a fresh receipt includes a failing, ambiguous or invalid indicator
- **THEN** the update check fails and the diagnostic command returns nonzero

#### Scenario: Legacy timestamp

- **WHEN** a valid fresh timestamp is the only update evidence
- **THEN** retain the legacy freshness check without changing the receipt
