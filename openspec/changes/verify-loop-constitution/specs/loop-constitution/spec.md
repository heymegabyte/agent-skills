## Purpose

Give every project portable instructions for authorized work and isolated verification while preserving local customizations during upgrades.

## ADDED Requirements

### Requirement: Portable loop instructions

The installed constitution SHALL describe project-specific authority, isolated synthetic tests and observable completion without relying on a particular human login.

#### Scenario: Fresh installation

- **WHEN** a user previews initialization and then applies it to a blank project
- **THEN** preview leaves it empty and application installs the shared constitution beside the seed documents
- **AND** the instructions distinguish actual evidence from simulation and keep tests away from real accounts

#### Scenario: Upgrade and repeat

- **WHEN** a project has an older shared constitution, local notes and a customized bootstrap
- **THEN** preview leaves the project intact, application refreshes the constitution and repeated application preserves all project-owned bytes

#### Scenario: Evidence from a browser

- **WHEN** a user journey requires a browser or visual comparison
- **THEN** the instructions scope access, use synthetic data and limit retention of recordings and traces
