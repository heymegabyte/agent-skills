## Purpose

Require independent sources and a documented resolution for every reported conflict before sending research to reviewers.

## ADDED Requirements

### Requirement: Account for reported conflicts

Every conflict SHALL have a single evidenced resolution covering all reporting receipts before conference dispatch.

#### Scenario: Unrelated citation

- **WHEN** a resolution references a different query or omits a reporting receipt
- **THEN** the conflict remains unresolved

#### Scenario: Verified resolution

- **WHEN** one decision cites the reporting evidence
- **THEN** the result retains a snapshot of the decision and binds it to the saturation digest

### Requirement: Validate research coverage

The gate SHALL reject inconsistent coverage or an empty set of required domains and check the result digest before independent review.

#### Scenario: Modified gate

- **WHEN** a caller changes a blocked result to ready or edits its retained evidence
- **THEN** no independent provider receives the request

#### Scenario: Separate batches share one source

- **WHEN** primary and alternative receipts collected separately only cite the same source
- **THEN** the combined review remains blocked

#### Scenario: Invalid observation date

- **WHEN** a rail reports a nonexistent day or a timestamp without an explicit zone
- **THEN** reject the observation while allowing valid publication dates with day precision
