## Purpose

Generate API references that preserve operation details without delegating permission or retry decisions to descriptions from a provider.

## ADDED Requirements

### Requirement: Review a request

The generator SHALL keep operation data out of the executable shell example and require review before sending.

#### Scenario: Unknown write outcome

- **WHEN** a write receives a timeout or a server error
- **THEN** the command requires reconciliation before any replay and limits reporting to sanitized details

#### Scenario: Template syntax in data

- **WHEN** a description includes template markers and additional lines
- **THEN** rendering keeps the values as data without granting shell permissions or adding command blocks

### Requirement: Verify the service inventory

The client tests SHALL check membership independently of the expected digests.

#### Scenario: Service omitted

- **WHEN** an installed client has no inventory entry
- **THEN** verification fails before operation counts are reported
