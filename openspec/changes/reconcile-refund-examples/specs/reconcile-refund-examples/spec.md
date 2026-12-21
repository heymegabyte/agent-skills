## Purpose

Prevent stale refund examples from authorizing unsupported financial operations or announcing unconfirmed results.

## ADDED Requirements

### Requirement: Scoped financial operation examples

The examples SHALL distinguish verified events from authorized operations, require reconciliation of ambiguous results and queue a receipt only after confirmed success.

#### Scenario: A claim is replayed or its input changes

- **WHEN** a competing worker claims the same operation or presents a different fingerprint
- **THEN** the statement changes no additional rows

#### Scenario: Refund updates are replayed

- **WHEN** the same confirmed provider refund is processed repeatedly
- **THEN** one receipt is queued within that account and mode and no pending or disputed operation can generate it
