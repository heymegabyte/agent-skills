## Purpose

Validate Exa credentials and confirm requested storage before deploying Worker secrets, leaving uncertain writes for reconciliation.

## ADDED Requirements

### Requirement: Validate Exa inputs and output

The helper SHALL reject malformed requests before accessing providers and keep credentials out of child arguments and diagnostics.

#### Scenario: Invalid command or credential

- **WHEN** the operator supplies malformed flags or a multiline key
- **THEN** no search or deployment occurs

#### Scenario: Failed validation

- **WHEN** the search command fails or returns a non-success status
- **THEN** no provider receives a write

### Requirement: Scope writes and report partial results

The helper SHALL select authentication before submitting one Worker write and confirm requested broker storage.

#### Scenario: Unknown deployment outcome

- **WHEN** Wrangler fails
- **THEN** the helper exits unsuccessfully without retrying or changing authentication

#### Scenario: Broker mismatch

- **WHEN** Infisical cannot confirm the intended value
- **THEN** the helper reports failure before a Worker deployment

#### Scenario: Shared OAuth pair

- **WHEN** either shared credential fails validation, storage or readback
- **THEN** the helper SHALL stop before deploying either Worker secret
