## ADDED Requirements

### Requirement: Machine-client gateway policy preserves authentication

The gateway SHALL preserve its credential requirement when accommodating an approved machine-client profile.

#### Scenario: A supported client encounters an edge block

- **WHEN** the gateway owner confirms an approved client is blocked by an edge rule
- **THEN** the owner verifies credentialed discovery and inference, unauthenticated rejection, and a bounded rollback before accepting a policy change
