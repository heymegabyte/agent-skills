## Purpose

Help teams apply migrations to the intended database, prove constraints with repeatable seeds and obtain fresh reads after writes.

## ADDED Requirements

### Requirement: Discover and verify migrations

The database recipe SHALL align the generator and runner paths, use explicit application targets and demonstrate enforceable constraints with local data.

#### Scenario: Repeat an isolated seed

- **WHEN** the documented seed runs twice after the migration
- **THEN** fixture identity remains stable and invalid references fail.

### Requirement: Select external database consistency

The Hyperdrive example SHALL default to the uncached primary and close each request client on success and failure.

#### Scenario: Read immediately after publishing

- **WHEN** the caller requests a fresh read with a replica configured
- **THEN** the query uses the primary even on a read-only request.
