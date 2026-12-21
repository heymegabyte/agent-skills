## Purpose

Verify OAuth sign-in against the selected provider while keeping sensitive redirect parameters private and reporting incomplete provisioning.

## ADDED Requirements

### Requirement: Verify OAuth redirects against the selected provider

The helper SHALL require a 302 to the selected provider's HTTPS authorization endpoint and SHALL omit redirect parameters from diagnostics.

#### Scenario: Misrouted callback

- **WHEN** an endpoint returns a different provider, origin, path, status or transport failure
- **THEN** verification fails without printing the Location

#### Scenario: A partial write

- **WHEN** a Worker secret write fails after another succeeds
- **THEN** the command fails without changing identity or automatically retrying

#### Scenario: Single provider rollout

- **WHEN** the operator provisions only one provider
- **THEN** verification probes only that provider and propagates its result
