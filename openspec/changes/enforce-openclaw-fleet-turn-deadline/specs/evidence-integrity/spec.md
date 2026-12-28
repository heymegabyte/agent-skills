## ADDED Requirements

### Requirement: Shared turn deadline

The initial provider and its fallback SHALL share one turn deadline.

#### Scenario: The first provider consumes the available interval

- **WHEN** the first provider consumes the available interval
- **THEN** do not allocate another full interval to the fallback and retain the timeout outcome
