## Purpose

Ensure the ownership CLI publishes only complete local claims and preserves existing owners.

## ADDED Requirements

### Requirement: Exclusive publication of complete records

The CLI SHALL keep incomplete writes private, preserve another claimant's record, and reject symbolic links at the ownership file and OpenSpec directory boundaries.

#### Scenario: Interrupted write

- **WHEN** a write fails after a partial record
- **THEN** the owner path remains absent and a subsequent claim can succeed

#### Scenario: Competing publication

- **WHEN** another owner publishes before the link
- **THEN** the CLI refuses the conflicting claim and preserves the published bytes

#### Scenario: Linked record

- **WHEN** an owner record is a symbolic link
- **THEN** the CLI rejects the operation without altering the link or its target
