## Purpose

Verify that repeated sandbox events produce exactly one fulfillment and that message delivery is confirmed independently of acceptance.

## ADDED Requirements

### Requirement: Verify actual fulfillment

The guide SHALL require one observable outcome for repeated sandbox events and distinguish accepted messages from delivery.

#### Scenario: Two events create no record

- **WHEN** the fulfillment count remains zero
- **THEN** the duplicate check fails
