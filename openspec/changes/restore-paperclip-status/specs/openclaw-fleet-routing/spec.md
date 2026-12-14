## ADDED Requirements

### Requirement: Report a verified inventory read

The status and health commands SHALL return only counts from the requested company and fail on an invalid or unavailable inventory.

#### Scenario: Controller reads agents

- **WHEN** the installed Paperclip operator returns distinct identified agents from Megabyte Labs
- **THEN** report observed counts and flag delivery as unverified

#### Scenario: Bad inventory

- **WHEN** a row is missing identity, duplicated or belongs to another company
- **THEN** exit nonzero without printing private content or provider diagnostics
