## Purpose

Recover exact command output from private, stable artifacts and retain the original result when filtering or evidence storage fails.

## ADDED Requirements

### Requirement: Recover private stable bytes

The adapter SHALL retain and recover only private regular artifacts in the selected store.

#### Scenario: Aliased or replaced data

- **WHEN** an artifact has another link or the store changes identity
- **THEN** no replacement bytes are returned and no linked journal is written

#### Scenario: Concurrent pruning

- **WHEN** an expired run is locked by another operation
- **THEN** cleanup skips the run

### Requirement: Leave the original command result available

The hook SHALL omit replacements when input or preview validation fails and bound receipt writes.

#### Scenario: Invalid input or filter output

- **WHEN** hook JSON is ambiguous or a preview contains binary data
- **THEN** the adapter leaves the original output intact

#### Scenario: Journal capacity

- **WHEN** a complete next row would exceed the byte ceiling
- **THEN** the journal remains unchanged
