## Purpose

Detect unsupported fingerprint selectors in catalog metadata.

## ADDED Requirements

### Requirement: Complete dead-path report

The audit SHALL use the router's YAML semantics, include portable declarations once and check selectors against emitted values.

#### Scenario: Shared metadata forms

- **WHEN** a rule and a portable skill use different valid YAML sequence forms
- **THEN** unsupported selectors appear in the report and the initial unknown stack is recognized

#### Scenario: CI finds invalid selectors

- **WHEN** a complete inventory contains unsupported paths
- **THEN** advisory mode succeeds and CI exits one with the same complete findings

#### Scenario: Scan cannot complete

- **WHEN** input is malformed or no catalog files are found
- **THEN** exit two and print a diagnostic without a partial report
