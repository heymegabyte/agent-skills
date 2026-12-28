## Purpose

Publish only the reviewed fleet commit, confirm the remote result and preserve the worktree when publication is uncertain.

## ADDED Requirements

### Requirement: Verified publication

A fleet turn SHALL publish only its admitted commit after all checks and confirm the target revision before reporting successful publication.

#### Scenario: Empty turn

- **WHEN** a turn produces an empty commit and no meaningful action
- **THEN** main remains unchanged and no success event is emitted

#### Scenario: Concurrent change

- **WHEN** the local HEAD moves during a push
- **THEN** only the recorded candidate can be sent and the changed worktree is retained

#### Scenario: Remote mismatch

- **WHEN** the observed remote tip differs from the candidate
- **THEN** retain the worktree, report the uncertainty and avoid an automatic retry

#### Scenario: Cleanup unavailable

- **WHEN** publication is confirmed but the worktree cannot be removed
- **THEN** preserve publication evidence and record a separate cleanup warning
