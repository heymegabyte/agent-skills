## Purpose

Enable an operator to verify the packaged OpenAI tools locally and migrate the client without exposing keys or moving tracked servers.

## ADDED Requirements

### Requirement: Offline discovery

The guide SHALL distinguish local tools from live service access and provide a credential-free discovery check against the pruning policy.

#### Scenario: Tool mismatch

- **WHEN** the server advertises a different tool set
- **THEN** the check fails before the operator enables it

### Requirement: Reversible migration

The guide SHALL describe credential injection and restoration of the previous approved registration.

#### Scenario: Candidate rejected

- **WHEN** discovery fails
- **THEN** both source directories remain available for rollback
