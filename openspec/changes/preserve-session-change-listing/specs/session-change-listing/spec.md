## Purpose

Provide reliable bounded startup context from local change and ownership inventories.

## ADDED Requirements

### Requirement: Preserve valid identifiers

The startup hook SHALL render valid structured change names without filtering substrings or relying on a human-readable heading.

#### Scenario: Name includes a tool substring

- **WHEN** a change name includes promise or shorthands
- **THEN** the name and task progress are eligible for display

### Requirement: Bound and isolate listings

The hook SHALL distinguish failures and empty results, bound output and keep ownership information independent of the change listing.

#### Scenario: Failed listing

- **WHEN** OpenSpec fails or returns malformed data
- **THEN** the hook reports the failure without exposing diagnostics and still checks ownership

#### Scenario: Large inventory

- **WHEN** an inventory exceeds its display limit
- **THEN** the hook shows a bounded subset and reports how many entries it omitted
