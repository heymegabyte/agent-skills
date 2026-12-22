## Purpose

Keep portable build instructions safe to reuse across authorized tenants.

## ADDED Requirements

### Requirement: Trusted boundaries in build examples

Build guidance SHALL keep authorization independent of presentation, client inputs and generated messages.

#### Scenario: Client attempts to introduce an action

- **WHEN** a browser supplies its own action registry
- **THEN** validation rejects that payload before inference

#### Scenario: Suspended room wakes

- **WHEN** a room resumes with connected sockets
- **THEN** the example requires reconstruction and a current access check before disclosure

#### Scenario: Consent changes

- **WHEN** a donor changes accepted terms
- **THEN** guidance requires renewed consent before a monthly charge
