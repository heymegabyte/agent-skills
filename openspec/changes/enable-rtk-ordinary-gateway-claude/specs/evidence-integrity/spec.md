## ADDED Requirements

### Requirement: Ordinary Claude routing

Evidence for ordinary Claude gateway execution SHALL identify the effective provider and the actual tool result.

#### Scenario: An isolated canary succeeds without an ordinary gateway run

- **WHEN** an isolated canary succeeds without an ordinary gateway run
- **THEN** record the canary scope and leave ordinary production adoption unverified
