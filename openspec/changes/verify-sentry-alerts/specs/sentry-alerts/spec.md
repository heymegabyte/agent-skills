## Purpose

Check that production Sentry alerts cover the intended monitor and reach the right Slack destination without changing alert settings.

## ADDED Requirements

### Requirement: Validate notification routing

The guide SHALL provide metric windows in seconds and verify an enabled production alert against the intended organization, project, monitor and Slack destination.

#### Scenario: Project mismatch

- **WHEN** the monitor belongs to another project
- **THEN** verification fails before treating the route as ready

#### Scenario: Incomplete readback

- **WHEN** a request fails or the alert has an unexpected destination
- **THEN** the check reports failure without mutating the alert
