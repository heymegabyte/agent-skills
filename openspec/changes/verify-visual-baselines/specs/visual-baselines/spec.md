## Purpose

Compare the intended page against approved viewport and full-page references at six widths without changing the baseline during verification.

## ADDED Requirements

### Requirement: Compare against an approved visual reference

The visual guide SHALL assign six named viewports before navigation, require the intended document and compare both viewport and full-page images without updating references during verification.

#### Scenario: Missing reference

- **WHEN** a baseline is absent from a verification run
- **THEN** the comparison fails and the missing reference stays absent

#### Scenario: Unexpected document

- **WHEN** navigation returns an error or a different page
- **THEN** the test fails before taking a snapshot
