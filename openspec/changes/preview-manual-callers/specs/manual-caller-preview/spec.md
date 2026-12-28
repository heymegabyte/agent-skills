## Purpose

Let an operator inspect the effect of local caller generation before making changes.

## ADDED Requirements

### Requirement: Preview the enabled roster locally

The generator SHALL support a local dry run that excludes disabled projects, preserves callers, directories, index and refs and cannot publish.

#### Scenario: Preview mixed destinations

- **WHEN** enabled targets have missing, different or matching caller bytes
- **THEN** report create, update or unchanged for each without remote calls or writes

#### Scenario: Conflicting options

- **WHEN** preview and publication are combined
- **THEN** reject the invocation before processing any target

### Requirement: Preflight parent directories

The generator SHALL reject a non-directory workflow ancestor during roster preflight.

#### Scenario: A later checkout is unusable

- **WHEN** a later workflow parent is a regular file
- **THEN** leave all earlier callers unchanged and fail the operation
