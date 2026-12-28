# delivery-traceability Specification

## Purpose

Keeps every hydrated requirement connected to owned execution, code, verification, integration, release, and consumer evidence while preserving exact resumable state.

## ADDED Requirements

### Requirement: Applicable CI gates reconciliation

Reconciliation SHALL require a passing CI result or explicit non-applicability for the observed integrated commit.

#### Scenario: Applicable checks lack success

- **WHEN** a matching integrated remote commit has failed, pending or unverified CI
- **THEN** the valid observation leaves the task incomplete with a missing `ci` edge

#### Scenario: No applicable checks

- **WHEN** the record explicitly identifies CI as not applicable and every other obligation is satisfied
- **THEN** reconciliation reports the task complete
