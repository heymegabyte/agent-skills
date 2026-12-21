## Purpose

Preserve the distinction between missing logs, reported deletions and verified observations when reviewing historical containment evidence.

## ADDED Requirements

### Requirement: Historical evidence integrity

The verifier SHALL bind the archived containment and rollout snapshots to the reviewed records and SHALL reject conflicting summaries without echoing input.

#### Scenario: Unavailable logs

- **WHEN** logs are recorded as unavailable
- **THEN** separate them from reported deletions and zero-header observations

#### Scenario: Altered evidence

- **WHEN** a run changes, an input disappears or an object repeats a key
- **THEN** exit unsuccessfully without exposing raw records

#### Scenario: Limited scope

- **WHEN** the stored checks agree
- **THEN** retain the rotation requirement and identify verification as offline
