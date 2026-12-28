## Purpose

Clean up stale plugin versions without removing installed packages or crossing cache boundaries.

## ADDED Requirements

### Requirement: Evidence before removal

Cleanup SHALL preserve all installed versions, reject unexpected arguments and require explicit application.

#### Scenario: Unknown or changing inventory

- **WHEN** a current inventory cannot confirm the candidate is stale
- **THEN** no candidate is removed on that evidence

#### Scenario: Confirmed old cache

- **WHEN** the operator supplies the apply flag with an old, unregistered version of a disabled plugin
- **THEN** remove only the verified version and report the deletion separately from preview counts
