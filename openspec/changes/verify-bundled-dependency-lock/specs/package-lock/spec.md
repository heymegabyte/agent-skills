## Purpose

Catch missing, unexpected or incorrectly versioned bundled dependencies before launching the installed CLI.

## ADDED Requirements

### Requirement: Check locked release dependencies

The source release check SHALL compare the packed dependency inventory with the npm
lock and root manifest before invoking the installed CLI.

#### Scenario: Stale package version

- **WHEN** a local dependency and its packed copy agree but differ from the lock
- **THEN** the release check rejects the mismatched package

#### Scenario: Missing transitive dependency

- **WHEN** a bundled dependency requires a package absent from the archive
- **THEN** the release check fails even if the local installation also lacks that package

#### Scenario: Foreign files

- **WHEN** development-only or undeclared packages contribute files
- **THEN** the release check rejects the package tree
