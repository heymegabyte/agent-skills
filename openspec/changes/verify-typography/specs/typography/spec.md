## ADDED Requirements

### Requirement: Verify extracted font names

The offline gate SHALL compare complete extracted family names against static declarations and supported stylesheet imports.

#### Scenario: Reject incomplete evidence

- **WHEN** a required family occurs only in script text or as a prefix
- **THEN** the command fails and identifies the missing role.
