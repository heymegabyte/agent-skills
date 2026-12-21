## Purpose

Compare intended release contents with actual package inventories so missing, changed or unintended files are caught before publication.

## ADDED Requirements

### Requirement: Compare actual JSR members

The checkout verifier SHALL compare the simulated publish inventory against tracked regular files selected by the package manifest.

#### Scenario: Changed inventory

- **WHEN** a simulation contains extra, missing or repeated paths
- **THEN** verification fails

#### Scenario: Agent alias

- **WHEN** an agent alias is excluded
- **THEN** the target must be a packaged regular agent profile

#### Scenario: Incomplete output

- **WHEN** the simulation output is incomplete or belongs to another package
- **THEN** verification fails

### Requirement: Exclude Python caches

The npm release SHALL exclude local Python bytecode and cache directories.

#### Scenario: Local metadata validation produced bytecode

- **WHEN** Python caches exist below packaged scripts
- **THEN** npm omits them and release verification rejects a contaminated inventory
