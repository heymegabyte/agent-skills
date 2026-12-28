## Purpose

Prevent automated events from starting standalone or reusable workflows and limit repository access to reading.

## ADDED Requirements

### Requirement: Manual execution

Standalone workflows SHALL permit dispatch only and use read-only repository permissions. The reusable fleet workflow SHALL run only when a manual dispatch initiated the caller chain.

#### Scenario: Scheduled caller

- **WHEN** the reusable workflow is called from a scheduled run
- **THEN** no shared job executes

#### Scenario: Standalone checks

- **WHEN** the repository workflows are inspected offline
- **THEN** every standalone workflow accepts only manual dispatch and cannot write issues or comments
