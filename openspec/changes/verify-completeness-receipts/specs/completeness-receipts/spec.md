## Purpose

Trace every archived assessment back to its requirement, task outcome and blocker while keeping disputed installation evidence visible.

## ADDED Requirements

### Requirement: Exact review coverage

The task 10.4 checks SHALL bind each assessment to the original OpenSpec domain and requirement, each numbered task to its historical disposition and both blocked requirements to the external blocker.

#### Scenario: A count-preserving substitution

- **WHEN** a task, finding or requirement is replaced without changing the total
- **THEN** validation reports a mismatch

### Requirement: Evidence boundaries

The checks SHALL preserve the original evidence and distinguish receipt integrity from independent installation evidence.

#### Scenario: Conflicting installation revisions

- **WHEN** the product review claims a revision different from the installation receipt
- **THEN** the discrepancy remains explicit and no new installation or release claim is made
