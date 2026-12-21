## Purpose

Verify runner readiness and worker outcomes so operators can resume incomplete work, reconcile uncertain results and safely retire disposable resources.

## ADDED Requirements

### Requirement: Retained scheduled context handoff

The fleet scheduler SHALL record a context checkpoint when a terminal admitted graph worker returns an in-progress report with a verified graph receipt.

#### Scenario: A later operator retrieves the incomplete task

- **WHEN** the retained checkout and coordinator evidence still match the checkpoint
- **THEN** the operator can verify the worktree and exact evidence digest
- **AND** the scheduler keeps the incomplete task outside the publication path
