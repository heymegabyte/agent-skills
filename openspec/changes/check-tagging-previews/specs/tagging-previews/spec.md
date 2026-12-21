## Purpose

Preview tagging headers using only valid trace and container identifiers supplied by the caller without implying delivery.

## ADDED Requirements

### Requirement: Explicit preview context

Tagging previews SHALL omit missing context and reject invalid supplied version 00 identifiers.

#### Scenario: Missing preview values

- **WHEN** a call supplies no header values
- **THEN** the result contains an empty header map and no claim of delivery

#### Scenario: Valid caller context

- **WHEN** a caller supplies a valid trace and container ID
- **THEN** both builders return the same header values
