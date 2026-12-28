## ADDED Requirements

### Requirement: Explicit route verification

A named OpenCode route SHALL be verified against the executing provider.

#### Scenario: The requested override is accepted but another provider runs

- **WHEN** the requested override is accepted but another provider runs
- **THEN** report the mismatch without counting it as a successful OpenCode execution
