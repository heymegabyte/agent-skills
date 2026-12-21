## Purpose

Verify published platform support against tracked adapter files, declared variant types and accurate inventory totals.

## ADDED Requirements

### Requirement: Tracked platform inventory

Gate 14 SHALL validate each declared platform against tracked content and compare the published platform totals.

#### Scenario: Local-only adapter

- **WHEN** a directory contains only untracked files or has lost its last tracked file
- **THEN** the validator rejects that variant

#### Scenario: Misleading label or path

- **WHEN** a tool label is blank or the declared variant kind differs from the tracked path
- **THEN** JSON output identifies the offending entry

#### Scenario: Stale support heading

- **WHEN** the support heading reports a different variant count from the manifest
- **THEN** the check reports the count mismatch
