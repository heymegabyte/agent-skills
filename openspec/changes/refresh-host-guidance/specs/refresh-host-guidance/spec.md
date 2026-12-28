## Purpose

Give operators reproducible Coolify and Docker planning guidance without assuming the current state of production hosts.

## ADDED Requirements

### Requirement: Provide verifiable host guidance

The host guide SHALL preserve authorization boundaries, describe the supported API and distinguish instance recovery from application data recovery.

#### Scenario: Prepare a service

- **WHEN** an operator selects a workload and prepares its configuration
- **THEN** they can identify the required identifiers, review private networking and validate Compose locally without real credentials

#### Scenario: Diagnose or restore a workload

- **WHEN** capacity or service health becomes uncertain
- **THEN** the guide starts with scoped inspection and describes verification before traffic resumes
