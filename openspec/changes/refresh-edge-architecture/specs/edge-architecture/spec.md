## Purpose

Help Worker implementers enforce authorization, budget and data boundaries when adapting architecture examples.

## ADDED Requirements

### Requirement: Keep Worker data scoped

The architecture guides SHALL derive identity from verified sessions, keep credentials private and treat retrieved material as untrusted.

#### Scenario: Wrong tenant

- **WHEN** a request supplies another tenant identifier
- **THEN** the server verifies access before reading data or selecting an agent

### Requirement: Respect rolling quotas

The limiter SHALL serialize admission, retain only bounded state and prevent shared caching of denials.

#### Scenario: Quota exhausted

- **WHEN** all slots remain inside the interval
- **THEN** the response includes 429 and a positive retry delay and a rejected request adds no event
