## Purpose

Update only the managed policy passage while preserving surrounding text and refusing ambiguous source identities or invalid encoding.

## ADDED Requirements

### Requirement: Preserve source identity

The manager SHALL refuse ambiguous identities, malformed digest declarations and unsafe text conversion before changing a target.

#### Scenario: Legacy projection

- **WHEN** a bare managed delimiter pair surrounds stale text
- **THEN** projection replaces that text while preserving the surrounding content

#### Scenario: Invalid metadata

- **WHEN** a policy field is blank or repeated or a managed digest is malformed
- **THEN** the manager returns a classified error

#### Scenario: Invalid target bytes

- **WHEN** installation would need to replace malformed UTF-8
- **THEN** the operation fails and the original bytes remain unchanged
