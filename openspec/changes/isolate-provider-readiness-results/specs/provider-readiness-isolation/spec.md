## Purpose

Prevent one caller or malformed transport evidence from changing another worker's readiness decision.

## ADDED Requirements

### Requirement: Isolate provider receipts

Workers SHALL share a pending probe and receive independent results. Cooldowns SHALL expire at their validated deadline.

#### Scenario: Caller edits a rejection

- **WHEN** one caller changes a returned readiness result
- **THEN** other concurrent and later callers retain the original outcome

### Requirement: Validate provider transport evidence

The adapter SHALL accept only integer HTTP statuses and valid retry timing. The local probe SHALL reject malformed responses and keep authorization data out of diagnostics and arguments.

#### Scenario: Invalid retry header

- **WHEN** the provider sends an invalid date or delay
- **THEN** the rejected attempt creates no cached deadline

#### Scenario: Service unavailable

- **WHEN** a 503 includes a future retry time
- **THEN** repeat checks reuse the rejection without triggering a throttled fallback

#### Scenario: Invalid local reply

- **WHEN** curl returns unexpected response lines
- **THEN** the readiness check fails without disclosing their contents
