## ADDED Requirements

### Requirement: Recover long-running jobs

Workflow polling SHALL use a stable operation identity and durable job record, enforce a deadline and attempt limit, and verify a successful result before returning.

#### Scenario: Observe lifecycle outcomes

- **WHEN** a job remains running at the observation deadline
- **THEN** the workflow stops polling and reports an unresolved outcome without restarting the job.
