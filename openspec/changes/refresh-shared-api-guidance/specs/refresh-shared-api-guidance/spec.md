## Purpose

Explain how to locate a named integration without disclosing values or borrowing another property's credentials.

## ADDED Requirements

### Requirement: Scope credential discovery

The guide SHALL separate product, host and deployment identities and keep service activation tied to the declared dependency.

#### Scenario: Missing binding

- **WHEN** metadata is unknown or access is denied
- **THEN** guidance preserves the existing value and identifies the unresolved dependency

#### Scenario: Integration selection

- **WHEN** a reader consults the catalog
- **THEN** categories identify candidate variable names and the distinction between public settings and privileged credentials
