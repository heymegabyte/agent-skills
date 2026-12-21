## Purpose

Bind graph operations to valid coverage requests and explicit index evidence.

## ADDED Requirements

### Requirement: Verify graph request scope

The graph adapter SHALL validate bounded relative paths and explicit generations before dispatch.

#### Scenario: Invalid coverage path

- **WHEN** a caller submits a non-array, non-string entry, drive-prefixed path, rooted path, parent segment or null byte
- **THEN** no graph tool runs

#### Scenario: Empty refresh baseline

- **WHEN** the previous generation is blank
- **THEN** refresh fails before contacting the index

### Requirement: Preserve malformed CLI failures

The graph adapter SHALL require a boolean error flag before classifying an index failure.

#### Scenario: Nonboolean error flag

- **WHEN** a failed status command returns a string error flag with a known fallback message
- **THEN** the adapter preserves the process failure
