## Purpose

Validate targets and confine reads to the selected roots. Compare exact bytes and restrict repair suggestions to managed policy blocks. Include the four repository and four installed instruction files.

## ADDED Requirements

### Requirement: Scoped observation

The checker SHALL verify the selected target using explicit evidence.

#### Scenario: Invalid target evidence

- **WHEN** an installed root is missing or a path escapes its root
- **THEN** report incomplete evidence or drift without probing a fallback location
