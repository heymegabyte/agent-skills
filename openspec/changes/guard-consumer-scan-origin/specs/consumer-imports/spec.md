## Purpose

Measure package use from committed source in the intended repositories, retaining original symbol identities through aliases and re-exports.

## ADDED Requirements

### Requirement: Read original committed objects

The verifier SHALL use the selected checkout and original Git objects for every step of the measurement.

#### Scenario: A Git hook supplies a different repository

- **WHEN** the scanner inherits a foreign Git directory
- **THEN** origins and revisions still belong to the selected checkouts

#### Scenario: A replacement ref changes a source file

- **WHEN** local Git replacement objects substitute consumer or provider source
- **THEN** the report still reflects the original committed names and declarations
