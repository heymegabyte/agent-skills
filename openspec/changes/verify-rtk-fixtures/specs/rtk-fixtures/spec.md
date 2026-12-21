## Purpose

Exercise RTK setup with disposable profiles and detect conflicting activations and ambiguous delivery receipts without relying on host settings.

## ADDED Requirements

### Requirement: Isolated setup discovery

The RTK setup suite SHALL run independently with isolated Python using temporary profiles and local fixtures.

#### Scenario: No prior imports

- **WHEN** the suite runs alone with Python isolated mode and a checkout containing the committed bundles
- **THEN** it resolves local doctor dependencies and ignores ambient client and Git settings

### Requirement: Observable state transitions

The suite SHALL check both successful and rejected activation, classification and receipt delivery paths.

#### Scenario: Two different candidates compete for one pin

- **WHEN** both installers expect the same previously active version
- **THEN** exactly one candidate becomes active and the other reports a stale pin

#### Scenario: A readback is ambiguous

- **WHEN** the receiver acknowledges a different trace or reports a rejected span
- **THEN** the fixture detects the mismatch and prevents an automatic repeat submission
