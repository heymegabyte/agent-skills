## Purpose

Describe safe Stripe integration and verification across billing, donations and agent payments.

## ADDED Requirements

### Requirement: Bind financial decisions to verified server state

The guide SHALL describe server-controlled pricing, authenticated billing identity, verified webhook delivery and idempotent reconciliation.

#### Scenario: Delayed settlement

- **WHEN** a customer returns before payment succeeds
- **THEN** the integration waits for authoritative payment and subscription state before provisioning

#### Scenario: Agent checkout

- **WHEN** a purchase originates from an agent
- **THEN** the guide requires a supported authorization flow and keeps Checkout secrets out of agent messages
