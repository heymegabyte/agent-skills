## Purpose

Validate incoming research requests before loading host adapters and keep rejected input out of diagnostics.

## ADDED Requirements

### Requirement: Validate governed intake before adapter evaluation

The CLI SHALL reject malformed UTF-8, invalid JSON and invalid required pipeline fields before loading host code.

#### Scenario: Malformed request

- **WHEN** a caller supplies invalid bytes or a string in place of an array of approved research rails
- **THEN** the process fails without loading the host or disclosing input fragments

#### Scenario: Valid request

- **WHEN** a valid request matches the hydrated prompt and checkout
- **THEN** the host receives the original prompt and approved research rail list
