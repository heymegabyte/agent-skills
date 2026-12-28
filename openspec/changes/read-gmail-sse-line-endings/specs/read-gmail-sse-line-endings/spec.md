## Purpose

Confirm Gmail results across valid event boundaries while preserving single-attempt delivery.

## ADDED Requirements

### Requirement: Decode complete events across fragmented lines

The connector SHALL accept LF, CRLF and CR event lines across chunks and require a complete event with a correlated response.

#### Scenario: Mixed event boundaries

- **WHEN** a split response ends with a carriage return and a blank line
- **THEN** the client returns the confirmed result and cancels remaining reads

#### Scenario: Truncated event

- **WHEN** transport closes without a final blank line
- **THEN** the connector reports an unconfirmed call without a retry
