## Purpose

Verify runner readiness and worker outcomes so operators can resume incomplete work, reconcile uncertain results and safely retire disposable resources.

## ADDED Requirements

### Requirement: Disposable scheduled graph cleanup

The coordinator SHALL remove terminal disposable indexes only after matching the host project identity to its fixture checkout.

#### Scenario: A fixture graph remains after a terminal canary

- **WHEN** the exact recorded project still belongs to the terminal disposable checkout
- **THEN** cleanup removes that project and verifies that the index is absent
- **AND** live or retained task projects remain outside the removal scope
