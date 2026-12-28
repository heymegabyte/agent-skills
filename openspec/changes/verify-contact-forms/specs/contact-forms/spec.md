## Purpose

Protect contact submissions against duplicate delivery and challenge mismatches while preserving the sender’s draft until storage is confirmed.

## ADDED Requirements

### Requirement: Confirm durable contact receipt

The guide SHALL validate challenge context, store at most one message per submission ID and preserve input until a matching receipt arrives.

#### Scenario: Lost response

- **WHEN** a sender retries an identical message with a fresh challenge
- **THEN** the original receipt is returned without resetting notification progress

#### Scenario: Conflicting input

- **WHEN** a submission ID is reused with different content
- **THEN** the stored message remains unchanged and the sender retains the draft

#### Scenario: Invalid challenge

- **WHEN** a challenge has a different hostname or action
- **THEN** the endpoint rejects it before storage
