## ADDED Requirements

### Requirement: Complete visual review

The screenshot tools SHALL use subscription authentication and validate structured model output before reporting findings.

#### Scenario: Six breakpoints pass

- **WHEN** all six current captures receive valid reviews scoring at least nine with no reported issues or failed checks
- **THEN** the batch exits successfully

#### Scenario: Review is incomplete

- **WHEN** a screenshot is missing, a tool fails or a response is malformed
- **THEN** the batch exits unsuccessfully without substituting old evidence
