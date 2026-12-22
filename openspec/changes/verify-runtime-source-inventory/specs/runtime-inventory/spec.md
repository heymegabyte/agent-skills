## Purpose

Make the maintained local configuration and server entrypoint unambiguous.

## ADDED Requirements

### Requirement: Validate the local registry

The repository SHALL supply the registry schema and test the committed JSONC without requiring local site repositories.

#### Scenario: Pending domain

- **WHEN** a pending domain omits its live verification target
- **THEN** the authoring check rejects the row before a contributor relies on it

### Requirement: Preserve the Stripe operation inventory

Removing intermediate generator files SHALL preserve the active source and enabled and disabled operations.

#### Scenario: Generator rerun

- **WHEN** a generator leaves an entrypoint backup or transformation intermediate
- **THEN** ordinary Git staging ignores the intermediate and includes the maintained entrypoint
