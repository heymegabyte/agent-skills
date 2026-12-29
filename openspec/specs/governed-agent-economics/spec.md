# governed-agent-economics Specification

## Purpose

Provides enforceable, reconcilable cost governance across companies, projects, agents, and individual autonomous executions.

## Requirements

### Requirement: Budgets apply at every authority level

The system SHALL enforce company, project, and agent budgets, using the most restrictive applicable remaining allowance.

#### Scenario: Project allowance is exhausted first

- **WHEN** company and agent capacity remains but the project reaches its hard limit
- **THEN** new project execution is rejected without consuming additional billable capacity

### Requirement: Executions reserve capacity before billable work

Billable execution SHALL obtain an idempotent budget reservation before provider invocation and settle or release it at termination.

#### Scenario: Execution is cancelled before provider use

- **WHEN** reserved work is cancelled without billable usage
- **THEN** its reservation is released and the available budget is restored

### Requirement: Warning and hard-stop thresholds are observable

The system SHALL emit a warning at the configured soft threshold and prevent new billable work at the hard threshold.

#### Scenario: Spend crosses the warning threshold

- **WHEN** settled plus reserved usage reaches the soft threshold
- **THEN** the ledger emits one deduplicated warning containing scope and remaining capacity

### Requirement: Unpriced and pending usage cannot bypass enforcement

Unpriced or stale pending usage SHALL be reconciled automatically and SHALL block additional work when configured exposure limits are exceeded.

#### Scenario: Provider price is temporarily unknown

- **WHEN** usage cannot be priced within the reconciliation window
- **THEN** the system records the exposure, applies the configured conservative policy, and surfaces accounting health as degraded
