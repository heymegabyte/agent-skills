## ADDED Requirements

### Requirement: Transcript preservation

Transcript maintenance SHALL preserve the current session header and existing rows.

#### Scenario: A current transcript is already initialized

- **WHEN** a current transcript is already initialized
- **THEN** verify its header and retained records after maintenance and leave earlier missing history unclaimed
