## Purpose

Confine Auth0 traffic to configured hosts and require fresh, actor-specific approval for delegated actions.

## ADDED Requirements

### Requirement: Isolate configured Auth0 destinations

Auth0 presets SHALL construct HTTPS endpoints only from configured DNS hostnames and
reject malformed input before transport without echoing credential material.

#### Scenario: Malformed issuer

- **WHEN** the domain contains a path, authority delimiter, invalid label or numeric address
- **THEN** neither flow sends a request

#### Scenario: Custom login hostname

- **WHEN** a trusted custom DNS hostname is configured
- **THEN** each client uses the corresponding canonical host for every token request

### Requirement: Preserve delegated identity

The guide SHALL keep provider exchange and action approval separate and bound to the verified actor.

#### Scenario: Delayed authorization

- **WHEN** approval is pending, expired or replayed
- **THEN** no action runs until a fresh matching approval can be consumed exactly once
