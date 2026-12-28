## Purpose

Help release owners confirm the exact candidate and migration history before relying on check results or applying changes.

## ADDED Requirements

### Requirement: Verify independent delivery evidence

The delivery guide SHALL reject incomplete or mismatched candidate evidence and require ordered migration history. The repair guide SHALL inspect existing checks without relying on Actions for release.

#### Scenario: A report belongs to another revision

- **WHEN** a passing check identifies a different candidate
- **THEN** the candidate gate rejects it

#### Scenario: A migration changed

- **WHEN** a previously applied filename has different recorded bytes
- **THEN** the proposed migration sequence stops before any apply

#### Scenario: Existing reports are incomplete

- **WHEN** checks are absent, pending or skipped
- **THEN** the operator sees unresolved evidence and verifies independently
