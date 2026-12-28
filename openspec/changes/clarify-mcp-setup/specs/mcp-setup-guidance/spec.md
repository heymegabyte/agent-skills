## Purpose

Enable operators to configure the six legacy bearer clients safely.

## ADDED Requirements

### Requirement: Provider-specific setup

The generator SHALL identify the per-process credential, intended API destination and redirect policy in each affected guide.

#### Scenario: Discovery without live credentials

- **WHEN** an operator follows the generated local discovery steps
- **THEN** the guide explains that listing tools does not verify provider access

#### Scenario: Ambiguous transport failure

- **WHEN** the outcome of a write is unknown
- **THEN** the operator is directed to reconcile its result before retrying
