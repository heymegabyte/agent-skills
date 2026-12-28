## Purpose

Detect changes to required platform decisions, package membership and release controls even when inventory counts stay constant.

## ADDED Requirements

### Requirement: Validate governed decisions

The offline policy check SHALL reject drift in mandatory decisions, tier membership, release constraints and verification gates.

#### Scenario: Exchanged libraries

- **WHEN** two tiers trade packages without changing their sizes
- **THEN** validation reports the membership discrepancy

#### Scenario: Unsafe release assumptions

- **WHEN** synchronization assumes a host update or the catalog permits consumer forks
- **THEN** validation rejects the setting

#### Scenario: Malformed metadata

- **WHEN** a policy field has the wrong type or JSON repeats an object key
- **THEN** the validator returns a diagnostic

#### Scenario: Changed package command

- **WHEN** the package check command no longer invokes the validator
- **THEN** validation reports the missing check
