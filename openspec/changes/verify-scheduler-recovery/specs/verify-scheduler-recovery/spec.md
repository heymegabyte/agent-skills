## Purpose

Stop automatic retries once integration begins or recovery fails. Require nonblank source evidence and wait for process closure before recovery.

## ADDED Requirements

### Requirement: Verified execution boundaries

The scheduler SHALL preserve the last verifiable state when evidence is incomplete.

#### Scenario: Incomplete evidence

- **WHEN** an adapter reports uncertain integration or cannot preserve worker state
- **THEN** record failure, keep dependent work blocked and require reconciliation before retry
