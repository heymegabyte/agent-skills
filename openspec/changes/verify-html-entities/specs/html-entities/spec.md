## Purpose

Catch character references that remain visible to readers or assistive technology after HTML decoding.

## ADDED Requirements

### Requirement: Distinguish encoded markup from literal text

The offline gate SHALL check parsed HTML text, accessible labels and application string literals and reject empty input.

#### Scenario: Verify a real project outcome

- **WHEN** a valid encoded ampersand becomes a single character but a double encoding leaves a literal character reference
- **THEN** only the remaining literal fails the text check.
