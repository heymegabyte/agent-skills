## Purpose

Catch malformed agent definitions and unresolved tool references before relying on a developer’s local configuration.

## ADDED Requirements

### Requirement: Offline validation of repository profiles

The validator SHALL check each local agent profile and sibling alias with the shared YAML reader and report errors independently of optional Claude settings.

#### Scenario: Clean home

- **WHEN** a valid profile uses a block list of tools and no settings file exists
- **THEN** the JSON report contains no errors and the process succeeds

#### Scenario: Invalid metadata

- **WHEN** a profile has duplicate keys, an empty tool list or a fractional turn limit
- **THEN** the report identifies the failing field or header and the process exits unsuccessfully

#### Scenario: Server name collision

- **WHEN** multiple configured names share a prefix with an unresolved tool reference
- **THEN** the validator warns about the missing exact name without rejecting the profile

#### Scenario: Broker recommendations need current evidence

- **WHEN** the repository resource broker is checked in an isolated home
- **THEN** its local fork and turn settings satisfy the catalog and promotional eligibility requires fresh evidence
