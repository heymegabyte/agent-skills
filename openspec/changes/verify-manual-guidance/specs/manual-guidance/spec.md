## Purpose

Keep manual verification instructions reproducible by checking review safeguards, isolation and protection against accidental snapshot updates.

## ADDED Requirements

### Requirement: Verify current manual procedures

The verifier SHALL reject missing review, evidence and isolation controls while allowing current commands.

#### Scenario: Snapshot writes enabled during verification

- **WHEN** verification no longer disables snapshot updates
- **THEN** the verifier fails
