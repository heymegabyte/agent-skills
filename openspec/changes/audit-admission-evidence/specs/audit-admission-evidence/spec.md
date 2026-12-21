## Purpose

Keep admission permission and outbox ownership enforceable across durable transitions.

## ADDED Requirements

### Requirement: Require an applicable admission decision

The ledger SHALL queue only the candidate admitted with valid evidence and capacity.

#### Scenario: Denied or altered candidate

- **WHEN** policy inputs are invalid, protected review is missing or an admission decision is forged or transferred
- **THEN** the ledger writes neither work nor a notification

### Requirement: Respect exclusive lease ownership

The ledger SHALL compare absolute instants and restrict acknowledgement and replay to eligible states.

#### Scenario: Worker loses ownership

- **WHEN** a lease expires
- **THEN** another owner can claim it immediately and the former owner cannot acknowledge it

#### Scenario: Active and cancelled deliveries

- **WHEN** an active lease is replayed or a cancelled notification is retried
- **THEN** no duplicate delivery becomes available

#### Scenario: Transaction fails

- **WHEN** notification insertion fails
- **THEN** the work insertion rolls back
