## Purpose

Provide a reproducible local token baseline for the entry files consumed by skill clients.

## ADDED Requirements

### Requirement: Measured token ceilings

The optional measurement command SHALL check each selected skill against the largest token count from its source and two generated entry files.

#### Scenario: Entry fits

- **WHEN** all three counts are at or below the declared limit
- **THEN** the report identifies the encoding, each count and a passing result

#### Scenario: Oversized or undeclared entry

- **WHEN** any entry exceeds its budget or its declaration is missing or invalid
- **THEN** the command identifies the affected skill and exits unsuccessfully

#### Scenario: Declaration-only reporting

- **WHEN** the operator omits the measurement flag
- **THEN** the command reads declarations without loading a tokenizer or downloading a vocabulary
