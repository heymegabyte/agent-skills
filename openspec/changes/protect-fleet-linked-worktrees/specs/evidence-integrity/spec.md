## ADDED Requirements

### Requirement: Preserve linked worktree custody

A fleet switch SHALL refuse activation or rollback before exchange when either checkout depends on external Git metadata, owns registered worktrees or cannot establish the absence of those registrations.

#### Scenario: Detached or unavailable worktree

- **WHEN** the active or incoming checkout has a detached, missing or stale linked worktree
- **THEN** the switch refuses without pruning registrations or moving either checkout

#### Scenario: Unverified Git directory

- **WHEN** a participant has a .git file or uninspectable registration metadata
- **THEN** the switch refuses even for a rollback slot

#### Scenario: Independent checkout

- **WHEN** the two checkouts have independent Git directories without registrations and all other guards pass
- **THEN** ordinary activation and rollback remain available
