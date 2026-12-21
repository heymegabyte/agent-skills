## Purpose

Keep the graph adapter responsive to valid requests and issue checkpoint receipts only for complete, successful queries.

## ADDED Requirements

### Requirement: Validate graph transport messages

The graph adapter SHALL reject invalid request identifiers and malformed graph argument envelopes before executing a query.

#### Scenario: Invalid request followed by a ping

- **WHEN** a malformed request precedes a valid ping
- **THEN** the adapter reports the appropriate error and replies to the ping with the original ID

#### Scenario: Unknown tool

- **WHEN** the client calls an unknown tool using tools/call
- **THEN** the adapter reports invalid parameters and does not run the graph CLI

### Requirement: Bind receipts to successful graph replies

The adapter SHALL record a checkpoint receipt only after receiving well-formed successful graph output.

#### Scenario: Child returns incomplete success

- **WHEN** the graph process returns only a success flag
- **THEN** the tool reports failure and leaves the receipt absent
