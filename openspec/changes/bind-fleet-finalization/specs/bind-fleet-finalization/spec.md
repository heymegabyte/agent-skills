## Purpose

Keep interrupted fleet runs from reporting an earlier or unverified success.

## ADDED Requirements

### Requirement: Finalize only the current run

The finalizer SHALL emit failure evidence for missing, unusable or unrelated run records and derive summaries from validated current data.

#### Scenario: Unverified run

- **WHEN** the job lacks completed execution evidence or a matching shared checkout
- **THEN** the generated record indicates failure even if the job environment reports success

#### Scenario: Resume from a valid record

- **WHEN** a current terminal record has an absent or stale summary
- **THEN** restore its summary without changing the original record or duplicating it on replay
