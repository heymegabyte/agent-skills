# evidence-integrity Specification

## Purpose

Defines evidence strength and dependency-closed proof for policy, runtime, release, and adoption claims.

## ADDED Requirements

### Requirement: Historical workflow inputs retain recorded identity

The operational workflow compiler SHALL compare the files it consumes with the corresponding recorded Git blobs before returning the historical ledger.

#### Scenario: Historical input has changed

- **WHEN** a task definition, requirement or referenced receipt differs from its recorded bytes
- **THEN** the compiler identifies the differing input and refuses to emit the ledger

#### Scenario: A separate review note changes

- **WHEN** only a note outside the historical compiler inputs changes
- **THEN** the original inputs reproduce the same ledger
