# evidence-integrity Specification

## Purpose
Makes control-plane decisions reproducible and tamper-evident through negotiated capabilities, explicit state machines, evidence graphs, and attestations.

## Requirements

### Requirement: Runtime capabilities are negotiated before use
The system SHALL discover and record supported API, schema, plugin, provider, model, and telemetry capabilities before enabling dependent behavior.

#### Scenario: Runtime lacks a required capability
- **WHEN** negotiation cannot prove compatible support
- **THEN** the feature remains disabled and readiness reports BLOCKED or UNVERIFIED

### Requirement: Evidence forms a content-addressed graph
Intent, policy, skill, model, source, test, cost, deployment, and evaluation receipts SHALL link by stable identity and digest.

#### Scenario: Linked evidence changes after a decision
- **WHEN** a referenced artifact no longer matches its recorded digest
- **THEN** the decision loses verified status and a finding is emitted

### Requirement: Critical transitions satisfy machine-checked invariants
Lifecycle, reservation, cancellation, failover, approval, and promotion transitions SHALL be validated against explicit state-machine invariants.

#### Scenario: Settled run retains a reservation
- **WHEN** invariant evaluation observes settled accounting with an active hold
- **THEN** validation fails and promotion is blocked

### Requirement: Executable releases carry provenance
Releaseable plugins, policy bundles, profiles, manifests, and upgrade plans SHALL carry verifiable source and build attestations where supported.

#### Scenario: Runtime receives an unattested policy bundle
- **WHEN** policy requires provenance and verification fails
- **THEN** activation is refused without replacing the last verified bundle
