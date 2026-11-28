# evidence-integrity Specification

## Purpose

Defines evidence strength and dependency-closed proof for policy, runtime, release, and adoption claims.

## Requirements

### Requirement: Evidence strength matches delivery claims

The system SHALL distinguish prose presence, generated output, simulated execution, runtime loading, local verification, package publication, consumer adoption, remote integration, and production behavior.

#### Scenario: Fake adapter integration test passes

- **WHEN** only a controlled simulator produced orchestration receipts
- **THEN** the system may verify mechanics but MUST NOT claim live provider, installed policy, package, consumer, remote, or production delivery

### Requirement: Policy receipts bind runtime instructions

Coordinator and worker policy receipts SHALL include the canonical policy identifier, version, digest, source revision, instruction surface, and launch provenance.

#### Scenario: Worker reports a different digest

- **WHEN** coordinator and worker policy receipts disagree
- **THEN** delegation validation fails and identifies the stale surface

### Requirement: Shared release evidence is dependency closed

Reusable capability evidence SHALL link source validation and commit to release workflow, published artifact identity, intended consumer resolution, lockfile state, consumer verification, and integrated consumer commit.

#### Scenario: Registry contains the version but consumer resolves an older one

- **WHEN** intended consumer dependency evidence does not match the released version
- **THEN** adoption remains incomplete and the stale dependency edge is reported

### Requirement: Verification records the checked source

For a scheduler that prepares an acceptance snapshot, final review SHALL receive the prepared source digest only after the scheduler confirms it matches the post-check source. The digest of the frozen check definition SHALL remain distinct from the checked source digest.

#### Scenario: A frozen check succeeds on a prepared snapshot

- **WHEN** the check succeeds and the scheduler confirms that the source did not change
- **THEN** each final reviewer can identify the checked source and correlate it with the integrated source

### Requirement: Completed supplemental reviews retain provenance

The coordinator SHALL retain the launcher and session identity, evidence identifiers, and request and response digests for a model-backed supplemental review with the corresponding wave record.

#### Scenario: Model review informs supplemental admission

- **WHEN** a model reviews evidence and the host assesses the returned candidate
- **THEN** the completed run associates the model review receipt with the host's disposition
- **AND** a wave that delivered supplemental work records the resulting state digest
