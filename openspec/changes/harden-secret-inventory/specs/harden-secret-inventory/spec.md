## Purpose

Keep local configuration presence diagnostics predictable and prevent secret disclosure through shell interpretation or output.

## ADDED Requirements

### Requirement: Bounded configuration checks

The command SHALL validate its invocation before lookups and report only presence metadata.

#### Scenario: Invalid request

- **WHEN** arguments are malformed or the script is sourced
- **THEN** the command returns a usage failure without contacting a helper or running a full report

#### Scenario: Presence lookup

- **WHEN** a configured source matches
- **THEN** the command reports its source without evaluating file contents or forwarding helper output
