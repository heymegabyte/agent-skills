## Purpose

Protect receipt identity and recoverability during telemetry migration.

## ADDED Requirements

### Requirement: Import only valid snapshots

The importer SHALL reject missing or redirected snapshot directories, multiply linked source files and invalid UTF-8 before committing migration evidence.

#### Scenario: A snapshot is unavailable

- **WHEN** a snapshot directory is missing or its input cannot be verified
- **THEN** the current journal and its migration markers remain unchanged and a valid retry can proceed

### Requirement: Preserve adjacent gateway pairs

The initial snapshot and final tail SHALL apply the same adjacent trace pair cutoff as journal writes.

#### Scenario: A pair crosses the oldest retained row

- **WHEN** the nominal cutoff falls between a Langfuse receipt and its matching eight-pillar receipt
- **THEN** both expire and a repeated import adds no records
