## Purpose

Generate accessible websites that protect visitor privacy. Verify public content, routes, assets and offline behavior through build evidence and rendered reviews.

## ADDED Requirements

### Requirement: Static asset evidence

The build check SHALL verify required file locations and all supported active resource attributes.

#### Scenario: Incomplete build

- **WHEN** a build lacks public HTML or a required file is empty or misplaced
- **THEN** fail the check

#### Scenario: Multiple sources

- **WHEN** a tag has more than one asset reference
- **THEN** check each candidate and ignore commented markup
