## Purpose

Verify runner readiness and worker outcomes so operators can resume incomplete work, reconcile uncertain results and safely retire disposable resources.

## ADDED Requirements

### Requirement: Runner readiness with exact RTK recovery

A readiness-only fleet job SHALL verify RTK presentation and exact recovery on its registered runner using the executable identified by its edition receipt.

#### Scenario: The runner completes the synthetic context probe

- **WHEN** the readiness-only workflow runs
- **THEN** it verifies Codebase Memory, Context Mode, and an RTK exact-byte recovery
- **AND** it reports bounded status and byte counts without invoking a model or publishing a repository change
