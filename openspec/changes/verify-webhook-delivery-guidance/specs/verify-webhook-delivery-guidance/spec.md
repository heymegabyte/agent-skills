## Purpose

Require reliable evidence for inbound events, outbound delivery and publication guidance.

## ADDED Requirements

### Requirement: Verified durable receipt

Webhook examples SHALL authenticate requests and persist one scoped work item before acknowledging accepted events.

#### Scenario: Duplicate delivery

- **WHEN** the same provider account and message identifier recur
- **THEN** retain one inbox entry and allow unrelated accounts to reuse the identifier

### Requirement: Authorized social delivery

The posting guide SHALL distinguish draft, scheduled and independently verified states.

#### Scenario: Scheduling returns an identifier

- **WHEN** a provider accepts a schedule without a live post
- **THEN** retain the identifier and reconcile the destination before claiming success or resubmitting
