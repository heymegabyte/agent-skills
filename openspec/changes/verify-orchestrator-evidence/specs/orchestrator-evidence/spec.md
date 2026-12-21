## Purpose

Require consistent verification receipts and preserve execution history independently of later changes by delivery adapters.

## ADDED Requirements

### Requirement: Consistent delivery evidence

The orchestrator SHALL accept only unambiguous passing receipts and preserve the execution record independently of adapter-owned objects.

#### Scenario: Inconsistent verification

- **WHEN** a host returns blockers, malformed evidence or a non-boolean approval
- **THEN** the pipeline rejects completion before refreshing improvements

#### Scenario: Review changes input or retained output

- **WHEN** a host edits review input or retains an alias to a receipt
- **THEN** the recorded execution history and validated verdict remain unchanged

#### Scenario: Incomplete proposal capture

- **WHEN** the writer returns an invalid OpenSpec proposal path
- **THEN** the pipeline rejects that finding for either contract or accepted implementation reuse
