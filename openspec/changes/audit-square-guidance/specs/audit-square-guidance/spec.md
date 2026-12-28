## Purpose

Keep Square payment guidance limited to explicitly authorized flows and prevent false completion claims on donations, renewals, refunds and webhook delivery.

## ADDED Requirements

### Requirement: Explicit Square scope and confirmed outcomes

The guide SHALL retain Stripe with Link by default, require a recorded Square request and show how to process payments from verified server state.

#### Scenario: A buyer retries a payment

- **WHEN** the original attempt has an uncertain outcome
- **THEN** the same request reuses its persisted key and amount, and only a reconciled completed payment triggers fulfillment

#### Scenario: A webhook is delivered

- **WHEN** an event reaches the integration
- **THEN** the handler verifies its raw body and configured notification URL before parsing, checks merchant scope and waits for durable deduplication before success

#### Scenario: A donor receives a receipt

- **WHEN** payment has been confirmed
- **THEN** the receipt uses verified transaction details and makes no blanket tax or fee promises
