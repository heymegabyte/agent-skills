## Purpose

Trace historical prompt preparation through coordinator and worker records without treating controlled probes as live runs.

## ADDED Requirements

### Requirement: Historical evidence integrity

Catalog verification SHALL distinguish installed instructions, native interception, wrapper fixtures and actual execution.

#### Scenario: Substituted wrapper

- **WHEN** a wrapper digest differs from its original Git blob
- **THEN** the strict history check fails

#### Scenario: Broken delegation

- **WHEN** the worker observes a different coordinator hydration identifier
- **THEN** the evidence suite rejects the handoff

#### Scenario: Unobserved execution

- **WHEN** a controlled capability probe claims live provider execution
- **THEN** the evidence suite rejects the conflicting scope
