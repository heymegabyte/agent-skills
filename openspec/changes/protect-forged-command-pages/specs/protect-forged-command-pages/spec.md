## Purpose

Prevent accidental removal of hand-maintained or unverified command pages during local skill maintenance.

## ADDED Requirements

### Requirement: Verified reversible compaction

The command SHALL leave discovery read-only and require an explicit verified skill and recoverable archive before moving pages.

#### Scenario: Candidate contains unrelated data

- **WHEN** a page differs from freshly generated output or the command tree contains extra files or links
- **THEN** the command rejects the change before modifying the skill

#### Scenario: Verified output

- **WHEN** the exact generated tree matches and archival is explicitly requested
- **THEN** the original guide and pages remain recoverable and the resulting guide preserves its metadata and endpoint inventory
