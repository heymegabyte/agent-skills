## Purpose

Separate caller registration from publication and protect disabled projects and unsynchronized checkouts during rollout.

## ADDED Requirements

### Requirement: Authorize publication independently

Registration SHALL never publish callers. Only an explicit push request may publish enabled callers.

#### Scenario: Disabled repository

- **WHEN** an approved roster contains a disabled project
- **THEN** its checkout remains untouched

### Requirement: Protect target state

The generator SHALL validate the full selected roster before writing and verify published commits.

#### Scenario: Invalid second target

- **WHEN** a later checkout is missing, redirected or unsafe
- **THEN** earlier callers remain unchanged

#### Scenario: Publication

- **WHEN** a clean synchronized target needs a caller
- **THEN** publish only the manual caller with matching SHA strings and verify remote main
