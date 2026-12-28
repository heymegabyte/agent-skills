## Purpose

Respect approved conference capacity and record participation accurately throughout material prompt hydration.

## ADDED Requirements

### Requirement: Bounded conference participation

The coordinator SHALL enforce host slot ceilings and observed availability before selecting the review roster, regardless of how the provider list was supplied.

#### Scenario: Explicit allocation conflicts with a host limit

- **WHEN** a provider is configured with positive capacity and its host limit is zero
- **THEN** no conference work is assigned to that family

#### Scenario: The lead cannot participate

- **WHEN** the required lead has no approved slot
- **THEN** the coordinator stops before research or provider calls

#### Scenario: An unavailable architect appears in the roster

- **WHEN** fewer than two distinct eligible architects can actually receive high-risk assignments
- **THEN** the conference cannot claim the second review or proceed to execution

#### Scenario: A supplemental change omits the slot limits

- **WHEN** a host starts a supplemental change with a new contract
- **THEN** its conference retains the original ceilings and respects any tighter limits
