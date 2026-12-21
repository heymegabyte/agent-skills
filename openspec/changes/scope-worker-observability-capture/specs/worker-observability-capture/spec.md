## Purpose

Help Worker operators limit collection of sensitive data and verify which authorized events reach each monitoring destination.

## ADDED Requirements

### Requirement: Separate telemetry readiness from capture

The shared observability guidance SHALL preserve monitoring ownership and gate capture on the route, destination, authorization, event schema, and consent.

#### Scenario: Configure a Worker serving sensitive requests

- **WHEN** automatic instrumentation cannot exclude or sanitize sensitive request context
- **THEN** the policy instructs maintainers to disable automatic request collection for that Worker
- **AND** delivery verification distinguishes submitted events from queryable events and protects synthetic and customer identifiers

#### Scenario: Gateway request headers and Logpush differ

- **WHEN** a Worker suppresses AI Gateway request payload logging
- **THEN** the operator independently verifies cache, Logpush destinations, downstream provider retention, and the deployed gateway settings before submitting sensitive input.
