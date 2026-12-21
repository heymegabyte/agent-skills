## Purpose

Allow local verification of the Resend adapter without exposing credentials or changing provider state.

## ADDED Requirements

### Requirement: Distinguish inventory from authorization

The guide SHALL describe shipped protections accurately and provide a discovery-only check for the entire local inventory.

#### Scenario: Inspect the server without a credential

- **WHEN** an operator builds the current adapter and lists its tools
- **THEN** the documented inventory matches the server without any Resend API request

#### Scenario: Review a migration

- **WHEN** an operator prepares a replacement
- **THEN** the previous checkout stays intact and the client configuration contains no literal key
