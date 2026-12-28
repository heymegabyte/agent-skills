## Purpose

Detect release changes while keeping managed installations unchanged.

## ADDED Requirements

### Requirement: Independent RTK release reporting

The manual report SHALL identify upstream, active and staged releases and verify declared archive digests independently of upstream version changes.

#### Scenario: Undeclared stable release

- WHEN the newest stable version differs from both declared versions
- THEN request compatibility review and still check both pinned releases

#### Scenario: Unreliable metadata

- WHEN a declared archive is missing, duplicated or has a different digest
- THEN fail the report without changing installer pins
