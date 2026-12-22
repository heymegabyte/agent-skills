# Verification family guidance

## Purpose

Help authors select applicable tests and distinguish current execution from historical evidence.

## ADDED Requirements

### Requirement: Current evidence for family claims

Each of the fifteen guides SHALL retain thirty catalog entries, identify historical evidence and give a positive example and negative control.

#### Scenario: Historical success without a current result

- **WHEN** a pilot row is verified and no current test ran
- **THEN** the reviewer records the current obligation as unverified

### Requirement: Browser isolation evidence

The guide SHALL separate coordinator records from Playwright resource ownership.

#### Scenario: Allocation without a context

- **WHEN** a coordinator returns an identifier without creating a browser context
- **THEN** the reviewer rejects that identifier as proof of isolation
