## Purpose

Keep generated skill and command metadata readable by the catalog.

## ADDED Requirements

### Requirement: Portable metadata

The generator SHALL preserve valid punctuation and Unicode across header parsing and replace isolated surrogate code units with the replacement character.

#### Scenario: Embedded separator

- **WHEN** an API title or command summary contains a delimiter between Unicode line separators
- **THEN** the release parser reads the complete header and the delimiter stays inside the field
