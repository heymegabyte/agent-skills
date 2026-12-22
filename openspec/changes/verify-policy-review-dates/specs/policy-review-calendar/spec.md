## Purpose

Keep platform rule review declarations aligned with their approved module revisions.

## ADDED Requirements

### Requirement: Exact review declaration

The validator SHALL compare each rule's unique leading review date and pack to its own approved values.

#### Scenario: The OAuth review advances

- **WHEN** the reviewed OAuth rule declares 2026-12-21 in its header
- **THEN** the module passes without changing the expected dates of other rules

#### Scenario: A document contains misleading examples

- **WHEN** an expected field occurs only in body text or a duplicated header
- **THEN** validation fails even when the expected value occurs somewhere in the file
