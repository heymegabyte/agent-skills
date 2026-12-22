## Purpose

Make the meaning of each advisory rating explicit.

## ADDED Requirements

### Requirement: Distinguish rating scales

The dashboard SHALL identify the rating basis of each audit and distinguish mixed totals from severity counts.

#### Scenario: Exact phrase overlap

- **WHEN** multiple files declare a shared trigger
- **THEN** the dashboard labels its confidence count and preserves the original number

#### Scenario: Unavailable producer

- **WHEN** a child report fails
- **THEN** its row retains its rating basis and contributes no counts
