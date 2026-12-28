## ADDED Requirements

### Requirement: Compound command handling

Gateway classifier evidence SHALL distinguish command eligibility, exact recovery and task completion.

#### Scenario: Filtering and recovery pass but the completion report fails

- **WHEN** filtering and recovery pass but the completion report fails
- **THEN** retain the tool-level evidence and mark the overall turn incomplete
