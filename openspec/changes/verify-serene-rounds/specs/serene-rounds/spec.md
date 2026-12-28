## Purpose

Keep historical scores separate from live maintenance and verify each authorized improvement before starting another round.

## ADDED Requirements

### Requirement: Distinguish evidence from history

The controller SHALL read historical scores without invoking maintenance.

#### Scenario: Stale home adapter

- **WHEN** the operator requests history with a different home installation
- **THEN** only the bundled historical index is used and no result claims live verification

### Requirement: Verify qualifying work

The loop SHALL validate every idea before invoking owners and halt on missing verification.

#### Scenario: Mixed scores

- **WHEN** a round contains scores of 7.99 and 8
- **THEN** only the qualifying idea can reach an authorized owner
- **AND** failed checks prevent the next round
