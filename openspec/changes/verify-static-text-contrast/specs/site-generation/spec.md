## Purpose

Generate accessible websites that protect visitor privacy. Verify public content, routes, assets and offline behavior through build evidence and rendered reviews.

## ADDED Requirements

### Requirement: Contrast evidence

The static command SHALL report failure for inadequate supported pairs and separate incomplete coverage from successful measurement.

#### Scenario: Insufficient evidence

- **WHEN** no pair is measurable or a declared pair cannot be resolved
- **THEN** report incomplete coverage and return nonzero

#### Scenario: Explicit type size

- **WHEN** a selector name implies large text without a qualifying size
- **THEN** evaluate the normal text threshold
