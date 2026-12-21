## Purpose

Keep worker leases tied to the approved directory and original commit even if the path or local Git references change.

## ADDED Requirements

### Requirement: Preserve approved worker root identity

The local adapter SHALL reject a changed root before allocating a worker or passing its directory to a scheduler callback.

#### Scenario: Replacement before allocation

- **WHEN** the approved directory is renamed and a replacement occupies its path
- **THEN** allocation fails before creating a lease there

#### Scenario: Replacement after allocation

- **WHEN** a root is redirected after creation
- **THEN** subsequent worktree callbacks fail until the original root is restored

#### Scenario: Invalid configuration

- **WHEN** the root is blank, absent or a file
- **THEN** adapter construction fails

### Requirement: Validate at the lease boundary

The allocator SHALL check the root under the repository capacity lock and use the original Git objects for the requested revision.

#### Scenario: Root validation fails under lock

- **WHEN** the root check fails after admission
- **THEN** the lock is released without creating a worker directory

#### Scenario: Local Git replacement

- **WHEN** Git replacement metadata shadows the frozen commit
- **THEN** the new worktree contains the original committed files
