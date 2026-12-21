## Purpose

Select relevant skills and their dependencies within budget using the request, project and session. Preserve permissions and evidence when handing off work.

## ADDED Requirements

### Requirement: Check lifecycle before a CEO handoff

The operations procedure SHALL distinguish compatibility status from lifecycle holds and blocked verification without changing any agent state.

#### Scenario: Verification stopped

- **WHEN** a paused CEO is verifying with no holds and a required retry
- **THEN** exclude the agent from capacity, preserve the pause and record the need for review without retrying

#### Scenario: Missing evidence

- **WHEN** a client omits lifecycle information
- **THEN** retain unverified status and do not infer authority from an empty or missing field
