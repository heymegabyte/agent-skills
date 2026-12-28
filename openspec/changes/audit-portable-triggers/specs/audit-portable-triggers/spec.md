## Purpose

Report shared phrases across canonical sources available to the offline router.

## ADDED Requirements

### Requirement: Portable trigger coverage

The trigger audit SHALL include public portable skills exactly once and retain the existing report format.

#### Scenario: Portable and root triggers overlap

- **WHEN** a portable skill shares a trigger with a rule and an alias points to a canonical skill
- **THEN** the report includes both declaring files and counts the canonical skill once

#### Scenario: Invalid portable catalog

- **WHEN** a portable name disagrees with its directory or a public alias cannot be resolved to a root skill
- **THEN** the audit exits with status 2 and no partial report

#### Scenario: Excluded directories

- **WHEN** hidden or dependency folders declare triggers
- **THEN** those declarations do not appear in the trigger report
