## Purpose

Verify runner readiness and worker outcomes so operators can resume incomplete work, reconcile uncertain results and safely retire disposable resources.

## ADDED Requirements

### Requirement: Separate coordinator and worker terminal observations

The graph gateway SHALL record a scoped terminal receipt after worker and endpoint teardown. The scheduler SHALL treat an unsuccessful coordinator call without matching terminal evidence as indeterminate.

#### Scenario: Connection to an admitted worker is lost

- **WHEN** the coordinator cannot establish the worker outcome
- **THEN** the report preserves the coordinator exit and the original run identity
- **AND** the report requires reconciliation before a replacement dispatch
