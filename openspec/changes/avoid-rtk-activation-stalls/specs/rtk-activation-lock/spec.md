## Purpose

Allow unattended RTK setup to report an occupied activation lock.

## ADDED Requirements

### Requirement: Preserve a busy installation

RTK setup SHALL return a nonzero result on activation lock contention without waiting for the holder or modifying the managed activation.

#### Scenario: Removal during another setup operation

- **WHEN** a cooperating process holds the exclusive lock
- **THEN** removal reports contention while the holder still owns the lock and leaves the activation intact

#### Scenario: Retry after release

- **WHEN** the holder closes its descriptor and removal is retried
- **THEN** the expected managed link is removed and the executable is retained
