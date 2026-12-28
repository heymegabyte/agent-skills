## Purpose

Ensure versioned context installations reflect exactly the verified archive bytes and remain safe to reuse.

## ADDED Requirements

### Requirement: Verified release staging

The installer SHALL extract the verified snapshot and reject unsafe pre-existing paths without replacing them.

#### Scenario: Input changes after verification

- **WHEN** the original archive changes before extraction
- **THEN** only the bytes that passed the pin check can appear in the installation

#### Scenario: Reuse encounters drift

- **WHEN** a staged file has an extra hard link or a directory becomes writable by others
- **THEN** repeat staging fails without modifying that installation

#### Scenario: Projection failure

- **WHEN** an RTK projection lacks the expected Claude hook declaration
- **THEN** no projection is published and the command prints no binding paths
