## Purpose

Help offline readers find packaged skills, profiles and conventions through reproducible guides that preserve source content.

## ADDED Requirements

### Requirement: Reproducible discovery guides

The short guide SHALL expose one resource per list item and all packaged skill and agent profiles.
The long guide SHALL reproduce the short guide followed by the canonical conventions.

#### Scenario: A maintainer revises the catalog

- **WHEN** either input changes
- **THEN** checking the long guide reports drift without writing
- **AND** explicit regeneration restores exact agreement

#### Scenario: An offline reader follows a profile

- **WHEN** a reader opens either guide in the extracted package
- **THEN** local targets resolve without a source checkout or alias links
