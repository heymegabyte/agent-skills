## Purpose

Keep Stripe Checkout guidance visible when a website request also includes social login, even when the routing budget is limited.

## ADDED Requirements

### Requirement: Surface payment guidance on compound Stripe Checkout requests

The prompt hook SHALL surface the payments rule for a website request combining Stripe Checkout and social login while preserving all seven website recovery references and the 15-entry shortlist limit.

#### Scenario: Default budget

- **WHEN** the default profile routes a website build with Stripe checkout and social login
- **THEN** the hook lists `rules/payments` as a selected trigger match

#### Scenario: Lean budget

- **WHEN** the lean profile routes the same request
- **THEN** the hook lists `rules/payments` either as a selected match or as a deferred reference, never both
