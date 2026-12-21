## Purpose

Make repository bootstrap safe for existing consumer files and accurate for the intended public directory.

## ADDED Requirements

### Requirement: Respect target boundaries

The generator SHALL reject unsafe paths and ambiguous roots and honor each preservation request.

#### Scenario: Linked artifact

- **WHEN** an artifact or one of its repository directories redirects to another location
- **THEN** the generator leaves the external target unchanged and withholds readiness for the linked artifact

#### Scenario: Multiple preserved repositories

- **WHEN** the CLI receives repeated preservation options
- **THEN** it inspects every named repository without editing it

### Requirement: Generate scoped defaults

The generator SHALL preserve existing credentials and application protocols and place public defaults in the chosen deployment directory.

#### Scenario: Frontend deployment

- **WHEN** frontend public assets are in use
- **THEN** that directory contains the disclosure, crawler rules and discovery document without overwriting custom text

#### Scenario: Stale disclosure

- **WHEN** the disclosure is expired or lacks a contact
- **THEN** the report marks it incomplete while preserving the owner's file

#### Scenario: Existing provider integration

- **WHEN** the generator encounters legacy intake routes or a shell startup template
- **THEN** it leaves authentication, callback implementation and credential loading unchanged
