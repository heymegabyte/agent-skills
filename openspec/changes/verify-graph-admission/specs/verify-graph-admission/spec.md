## Purpose

Bind each graph admission to the verified dispatch before spending its single launch authorization.

## ADDED Requirements

### Requirement: Bound admission reads

The gateway SHALL read at most 16 KiB plus one overflow byte from a regular admission file and reject linked files, malformed UTF-8 and invalid identities.

#### Scenario: Invalid record

- **WHEN** an admission file is linked, malformed or oversized
- **THEN** consumption fails without creating a marker

### Requirement: Verify before consumption

The gateway SHALL compare validator output with the admitted dispatch before claiming it and preserve exclusive consumption after validation.

#### Scenario: Validator returns another checkpoint

- **WHEN** a validator returns an inconsistent checkpoint or invalid JSON
- **THEN** the request remains available for a corrected validation

#### Scenario: Concurrent claimants

- **WHEN** two callers verify the same request
- **THEN** only one caller consumes it
