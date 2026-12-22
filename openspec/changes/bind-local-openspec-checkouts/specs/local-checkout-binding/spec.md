## Purpose

Ensure local OpenSpec publication and its downstream worker operations use the intended host and worker checkouts.

## ADDED Requirements

### Requirement: Bind local operations to explicit checkout roots

The local pipeline SHALL use the supplied host and worker roots independently of inherited Git settings and preserve unrelated repositories.

#### Scenario: Foreign hook settings

- **WHEN** another repository supplies Git coordinates or an index
- **THEN** approved changes, worker state and evidence remain scoped to the requested checkout

#### Scenario: Invalid checkout

- **WHEN** the supplied checkout is blank or a nested non-root directory
- **THEN** the operation fails before modifying the current or enclosing checkout

#### Scenario: Unrelated worker

- **WHEN** a worker shares a commit with the host but has a separate Git common directory
- **THEN** integration and recovery refuse the unrelated worker
