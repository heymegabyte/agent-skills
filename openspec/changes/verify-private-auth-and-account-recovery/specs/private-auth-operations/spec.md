## Purpose

Test denied sign-ins, account closure and isolated recovery without exposing private authentication details.

## ADDED Requirements

### Requirement: Verify private authentication and account recovery

The canonical human sign-in guidance SHALL require safe diagnostic output and verification of denied sign-ins and recovery after account closure.

#### Scenario: Relevant account task routes to the guidance

- **WHEN** an agent works on account closure or authentication failure behavior
- **THEN** the routed guidance requires synthetic failure canaries, delayed sign-in verification, and isolated restore replay with current ownership checks.
