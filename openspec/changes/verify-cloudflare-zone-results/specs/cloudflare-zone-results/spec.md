## Purpose

Apply Cloudflare policies only to confirmed targets, retain existing rules and report incomplete updates accurately.

## ADDED Requirements

### Requirement: Verified Cloudflare operations

The command SHALL validate inventory before applying changes, preserve unrelated policies and report only confirmed outcomes.

#### Scenario: Partial discovery

- **WHEN** inventory fails or a requested name is absent
- **THEN** exit unsuccessfully before sending any writes

#### Scenario: Zone scope

- **WHEN** a run selects named zones
- **THEN** apply only to those zones and omit account gateway writes

#### Scenario: Existing rule

- **WHEN** a phase includes a custom rule
- **THEN** retain it and add missing rules individually without replacing the phase

#### Scenario: Incomplete result

- **WHEN** a setting response contradicts the requested value or a phase returns no evidence
- **THEN** exclude the zone from the successful count and expose the failure

#### Scenario: Offline preview

- **WHEN** the caller asks for a dry run
- **THEN** report local manifest counts without any network requests
