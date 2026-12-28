## Purpose

Help operators select a least-privilege route and establish evidence before a migration.

## ADDED Requirements

### Requirement: Scope and route evidence

The estate guide SHALL distinguish installation policy and authorization from live service availability.

#### Scenario: Caller requests a route review

- **WHEN** the user asks for an inventory or a proposed route
- **THEN** the skill begins read-only, checks the profile selector and avoids broader fallback routes

#### Scenario: Consumer migration

- **WHEN** an operator prepares to retire a route
- **THEN** each consumer needs positive and negative authorization checks, result verification and tested rollback
