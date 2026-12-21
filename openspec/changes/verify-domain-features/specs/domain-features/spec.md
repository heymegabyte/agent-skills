## Purpose

Match public features and structured data to verified business facts and show donation progress only for a confirmed campaign.

## ADDED Requirements

### Requirement: Evidence-backed category selection

The domain guide SHALL preserve all 18 category profiles, require evidence for published features and structured data, and use approved project defaults for payment, communication, analytics and booking.

#### Scenario: Unconfirmed business category

- **WHEN** an organization lacks an established business classification or booking provider
- **THEN** the guide leaves the classification unresolved and requires an available, tested destination before showing a booking action.

### Requirement: Confirmed campaign evidence

The donation guide SHALL follow the existing Stripe-first template, require explicit recurring consent and suppress unreliable goal displays.

#### Scenario: Unavailable or mismatched campaign evidence

- **WHEN** a campaign total is stale or belongs to a different campaign, period or currency
- **THEN** the example returns no progress widget.

#### Scenario: Campaign exceeds its goal

- **WHEN** a verified total exceeds a positive goal
- **THEN** the example preserves the actual total and caps visual progress at the goal.
