## Purpose

Detect missing or ambiguous guidance before publishing the profile catalog.

## ADDED Requirements

### Requirement: Validate domain hints and profile coverage

The catalog test SHALL ensure every profile is reachable and each established hint selects exactly its documented profile.

#### Scenario: Swapped destinations

- **WHEN** two known hints select each other's profiles
- **THEN** the check fails even though the heading and row counts are unchanged

#### Scenario: Ambiguous hint

- **WHEN** a repository hint appears in multiple rows
- **THEN** the check fails

#### Scenario: Order-independent lookup

- **WHEN** valid rows move without changing their mappings
- **THEN** the check passes
