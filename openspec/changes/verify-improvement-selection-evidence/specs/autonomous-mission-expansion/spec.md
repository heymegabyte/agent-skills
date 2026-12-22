## ADDED Requirements

### Requirement: Improvement reports reflect observed work

The scorer SHALL describe accepted ideas as selections and SHALL count only refreshed rounds toward convergence.

#### Scenario: An empty baseline has only one refresh within budget

- **WHEN** both lists contain no winner and the two-round limit is reached
- **THEN** the result reports the cap and does not claim convergence

#### Scenario: Scoring selects a candidate

- **WHEN** an idea qualifies without an execution receipt
- **THEN** the ledger reports acceptance and makes no claim of delivery

### Requirement: Explicit improvement revisions identify possible commits

The improvement phase and its refreshes SHALL reject the null Git object ID.

#### Scenario: A null revision is supplied

- **WHEN** a phase, round or reopening supplies forty zeroes
- **THEN** validation rejects the observation without advancing the review
