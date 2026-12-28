## Purpose

Apply shared capability guidance in thin consumers.

## ADDED Requirements

### Requirement: Match declared platform packages

The router SHALL recognize exact shared package names for agent UI, identity, integrations, knowledge, content, media and telemetry under supported scopes.

#### Scenario: Thin consumer

- **WHEN** the project declares only the shared agent UI package
- **THEN** the agent UI platform rule receives a path match alongside the shared platform concern

#### Scenario: Unrelated dependency

- **WHEN** an unrelated scope or a longer package name resembles a known package
- **THEN** it supplies no specialized concern

#### Scenario: Partial manifest

- **WHEN** one dependency collection is malformed and another is valid
- **THEN** valid package evidence remains available
