## Purpose

Tie source receipts to the selected worktree, its actual local changes, tracking revision and installed link.

## ADDED Requirements

### Requirement: Checkout-bound source evidence

A source receipt SHALL describe the requested Git worktree root, a matching HEAD and local origin tracking branch, a clean checkout and an absent or matching installed link.

#### Scenario: Linked worktree

- **WHEN** a detached linked worktree has the expected revision and a matching installation symlink
- **THEN** the verifier returns the canonical worktree path and the verified local tracking revision

#### Scenario: Unrelated repository context

- **WHEN** inherited Git variables point to a clean checkout but the selected worktree has changes
- **THEN** the verifier reports the changes in the selected checkout

#### Scenario: Invalid source selection

- **WHEN** a path selects a subdirectory, a source argument repeats, or the installed link is unresolved
- **THEN** the verifier rejects the selection before issuing a receipt

#### Scenario: Ambiguous revision

- **WHEN** a local tag matches HEAD while the origin tracking branch differs
- **THEN** the verifier rejects the divergent checkout

#### Scenario: Hidden untracked paths

- **WHEN** local status configuration hides untracked work
- **THEN** the verifier still reports the selected checkout as dirty
