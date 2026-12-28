## Purpose

Protect private locations and account credentials while explaining which service actions are available and which still need approval or access.

## ADDED Requirements

### Requirement: Provider guidance

The catalog SHALL protect private data and distinguish provider limits from local preferences.

#### Scenario: Missing public approval

- **WHEN** an address has no explicit public approval
- **THEN** no third-party directions URL is returned

#### Scenario: Account access unavailable

- **WHEN** music generation cannot proceed through the official interface
- **THEN** return the creative draft without collecting browser credentials or claiming successful generation
