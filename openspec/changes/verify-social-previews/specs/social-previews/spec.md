## Purpose

Give each published social preview a URL tied to its final image and preserve prior versions for rollback.

## ADDED Requirements

### Requirement: Version published social previews

The media guides SHALL bind the public image URL to verified final bytes, expose consistent route metadata and retain referenced cards.

#### Scenario: A new release changes a preview

- **WHEN** the encoded image changes
- **THEN** its public path changes and the previous version remains available for rollback.

#### Scenario: A required preview is unavailable

- **WHEN** the object is missing or storage fails
- **THEN** the example returns an uncached error and the release check remains unresolved.
