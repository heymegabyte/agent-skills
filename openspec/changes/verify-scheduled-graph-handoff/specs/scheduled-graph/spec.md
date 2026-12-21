## Purpose

Admit scheduled work only within a valid lease and verify that retained evidence still describes the latest checkpoint.

## ADDED Requirements

### Requirement: Dispatch within a valid lease

A scheduled turn SHALL use a valid run identifier, successful index result, bounded prompt snapshot and a timeout within the remaining admission lease.

#### Scenario: Index reports an error

- **WHEN** the response contains an error alongside indexed status
- **THEN** the scheduler rejects it before writing run state

#### Scenario: Lease near expiry

- **WHEN** fewer than one whole second remains
- **THEN** the coordinator sends no agent request

### Requirement: Verify current incomplete evidence

The scheduler SHALL bind retained evidence to the latest checkpoint and the receipt state digest.

#### Scenario: Superseded or malformed evidence

- **WHEN** the receipt is stale, the evidence is incomplete as an artifact, or the bounded report is invalid
- **THEN** verification fails without issuing new authority
