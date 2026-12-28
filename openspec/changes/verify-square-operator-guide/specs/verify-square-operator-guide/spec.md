## Purpose

Prevent unintended Square production traffic during setup and make local handler behavior reproducible.

## ADDED Requirements

### Requirement: Verify Square setup without a transaction

The guide SHALL describe credential delivery, the fixed host, the active tool inventory and an offline read check.

#### Scenario: Setup

- **WHEN** an operator builds and registers the server
- **THEN** the instructions show an absolute entry point and keep tokens outside the registration file

#### Scenario: Offline verification

- **WHEN** the operator reviews the read example
- **THEN** its name, input and target agree with the local implementation and no production request is required
