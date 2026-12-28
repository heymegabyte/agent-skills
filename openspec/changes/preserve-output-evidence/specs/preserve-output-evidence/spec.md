## Purpose

Preserve decision evidence when condensing tool results and technical prose.

## ADDED Requirements

### Requirement: Distinguish presentation from evidence

Guidance SHALL identify the source and limits of recovered output and distinguish line counts from model token measurements.

#### Scenario: Native search recall loses a marker

- **WHEN** the recalled text omits the end of a line
- **THEN** the reviewer checks original evidence before concluding the marker is absent

#### Scenario: Historical savings

- **WHEN** a log reports fewer lines
- **THEN** the reviewer retains the historical count and reports model usage separately
