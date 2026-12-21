## Purpose

Preview and publish a consistent set of local skill documents with verified upload counts.

## ADDED Requirements

### Requirement: Inspect the selected inputs before publication

The command SHALL validate all selected inputs before transmitting a document.

#### Scenario: Invalid later entry

- **WHEN** a later filename collides with an earlier upload key
- **THEN** reject the entire batch before the first request.

#### Scenario: Local preview

- **WHEN** apply is absent
- **THEN** return the ordered manifest without credentials or network calls.

### Requirement: Confirm each acknowledgment

The command SHALL count only successful responses matching the requested item.

#### Scenario: Uncertain response

- **WHEN** a response contains invalid JSON or inconsistent evidence
- **THEN** stop, report previously acknowledged uploads and omit the response body.
