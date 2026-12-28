# evidence-integrity Specification

## Purpose

Defines evidence strength and dependency-closed proof for policy, runtime, release, and adoption claims.

## ADDED Requirements

### Requirement: Controlled release receipts identify the tested fixture

The verifier SHALL require the bundled repository identities, simulated commits, supported schema and complete evidence stage set before closing a controlled release.

#### Scenario: Substituted identity

- **WHEN** a caller changes the source or recipient while keeping the archive intact
- **THEN** the verifier reports the missing identity edge before contacting the registry

#### Scenario: Incomplete evidence selection

- **WHEN** an evidence option has no value or occurs twice
- **THEN** the verifier rejects the invocation without contacting a registry or emitting a passing receipt
