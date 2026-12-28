## Purpose

Provide consistent deployment instructions that protect existing traffic and keep tenant assignments isolated.

## ADDED Requirements

### Requirement: Explicit public entry points

Both owned-domain configurations SHALL select an exact custom hostname and disable alternate public endpoints.

#### Scenario: Inspect a proposed release

- **WHEN** an operator reads the generated Worker configuration
- **THEN** the canonical hostname is explicit and both development and preview URLs are disabled

### Requirement: Guard tenant activation

A hostname SHALL resolve to one verified tenant only while its evidence is current.

#### Scenario: Failed or delayed validation

- **WHEN** a claim lacks any required evidence or has expired
- **THEN** the tenant lookup returns no route

#### Scenario: Concurrent reassignment

- **WHEN** an old activation arrives after revocation or reassignment
- **THEN** the stale update cannot enable traffic for either tenant
