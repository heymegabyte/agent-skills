## Purpose

Verify that both routing profiles select essential website recovery guidance within budget from a clean offline checkout.

## ADDED Requirements

### Requirement: Verify both routing profiles

Release checks SHALL use local sources and temporary state without network requests.

#### Scenario: Website prompt

- **WHEN** either default profile routes a site creation request
- **THEN** the hook shortlist includes every recovery reference and the route respects its budget

#### Scenario: Missing router

- **WHEN** the checked-out router cannot run
- **THEN** the check fails even on hosts without an installed routing database
