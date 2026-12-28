## ADDED Requirements

### Requirement: Wildcard route evidence

Wildcard publication SHALL distinguish the Worker upload from completion of route configuration.

#### Scenario: The container update succeeds but the route operation fails

- **WHEN** the container update succeeds but the route operation fails
- **THEN** report partial publication and require verification of the intended hostname mapping
