## Purpose

Keep payment implementation guidance accurate while protecting account and transaction boundaries.

## ADDED Requirements

### Requirement: Provider and merchant scope

The rule SHALL distinguish supported provider behavior from merchant choices and explicit permissions.

#### Scenario: Plan checkout

- **WHEN** a project chooses a payment provider
- **THEN** Stripe and eligible Link remain the defaults and Square requires a recorded request
- **AND** pricing examples distinguish payment method and channel

#### Scenario: A dispute or cancellation arrives

- **WHEN** an event meets a local threshold without a matching mandate
- **THEN** record and escalate the decision without committing irreversible changes

### Requirement: Durable processing

The rule SHALL identify real provider events and separate event receipt from operation ownership.

#### Scenario: An operation is retried

- **WHEN** different events request the same business operation for an account in one mode
- **THEN** only one operation key can be claimed in that scope
- **AND** distinct accounts or modes remain isolated
