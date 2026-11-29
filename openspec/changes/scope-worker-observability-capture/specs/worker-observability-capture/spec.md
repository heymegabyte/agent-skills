## ADDED Requirements

### Requirement: Separate telemetry readiness from capture

The shared observability guidance SHALL preserve monitoring ownership and gate capture on the route, destination, authorization, event schema, and consent.

#### Scenario: Configure a Worker serving sensitive requests

- **WHEN** automatic instrumentation cannot exclude or sanitize sensitive request context
- **THEN** the policy instructs maintainers to disable automatic request collection for that Worker
- **AND** delivery verification distinguishes submitted events from queryable events and protects synthetic and customer identifiers
