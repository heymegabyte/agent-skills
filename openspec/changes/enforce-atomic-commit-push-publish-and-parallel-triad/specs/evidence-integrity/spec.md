## ADDED Requirements

### Requirement: Release closure

An authorized site release SHALL distinguish a pushed revision from published and verified production behavior.

#### Scenario: Source is pushed but publication, purge or live checks are incomplete

- **WHEN** source is pushed but publication, purge or live checks are incomplete
- **THEN** report the missing release evidence and preserve independent reuse findings with their owners
