## Purpose

Resume a run from validated checkpoints without losing ownership, dependencies or newer work. Require consistent evidence for each recorded outcome.

## ADDED Requirements

### Requirement: Checkpoint schema parity

The saved state SHALL conform to the published run schema including optional context metadata, phase evidence and dispatch outcomes.

#### Scenario: Context checkpoint

- **WHEN** a task records a worktree, tool versions, evidence, decisions and expiry
- **THEN** the contract accepts that checkpoint and rejects malformed fingerprints or missing tool versions

#### Scenario: Contradictory evidence

- **WHEN** a completed dispatch lacks a receipt, an unknown phase appears or a delivery action contradicts publication status
- **THEN** validation fails before persistence
