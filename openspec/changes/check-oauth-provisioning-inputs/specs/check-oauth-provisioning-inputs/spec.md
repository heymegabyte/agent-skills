## Purpose

Verify the provider and client in the first redirect. Bound host and credential inputs before provisioning and retain native sync exclusions.

## ADDED Requirements

### Requirement: Scoped observation

The checker SHALL verify the selected target using explicit evidence.

#### Scenario: Invalid target evidence

- **WHEN** a provider redirect names another client
- **THEN** fail verification without displaying the redirect or replaying writes
