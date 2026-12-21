## Purpose

Validate agent names and tool references independently of local registration.

## ADDED Requirements

### Requirement: Validate agent names and tool references independently of local registration.

The implementation SHALL validate agent names and tool references independently of local registration.

#### Scenario: the profile contains an invalid client name or incomplete tool selector

- **WHEN** the profile contains an invalid client name or incomplete tool selector
- **THEN** report a field error even when local settings are absent
