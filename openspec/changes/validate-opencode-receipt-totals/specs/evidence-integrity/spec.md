## Purpose

Defines evidence strength and dependency-closed proof for policy, runtime, release, and adoption claims.

## ADDED Requirements

### Requirement: Consistent OpenCode receipt totals

OpenCode readers and the Cloud collector SHALL reject impossible combinations of Bash counters before export.

#### Scenario: Invalid totals

- **WHEN** missing and eligible events together exceed Bash events, truncations exceed Bash events, or bytes or presentation time have no possible contributing receipt
- **THEN** reject the receipt without exporting it

#### Scenario: Independent truncation and usage

- **WHEN** truncation overlaps a missing receipt or a provider reports usage without any Bash events
- **THEN** accept otherwise valid counters
