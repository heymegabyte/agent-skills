## Purpose

Calculate workflow health from distinct runs, preferring GitHub results while retaining unmatched local observations.

## ADDED Requirements

### Requirement: Report authoritative workflow outcomes

Portfolio health SHALL prefer a valid GitHub observation over all matching local turns before truncating history.

#### Scenario: One workflow has multiple turns

- **WHEN** GitHub reports a run with historical or current receipts for the same repository and workflow run ID
- **THEN** only the GitHub result contributes to the window and streak for that run

#### Scenario: Unmatched receipt

- **WHEN** no valid GitHub record matches a local observation
- **THEN** the observer preserves the valid local turn even if its suffix resembles a different run

#### Scenario: Partial data

- **WHEN** malformed timestamps, invalid identifiers or missing files occur among valid observations
- **THEN** the observer skips them and counts startup failures while ignoring pending and requested work in the failure streak
