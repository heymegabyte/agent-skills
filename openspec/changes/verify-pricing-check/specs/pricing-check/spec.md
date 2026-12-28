## Purpose

Check unit prices against dated evidence, distinguish stale claims from missing annotations and flag incomplete source scans.

## ADDED Requirements

### Requirement: Reproducible price checks

The checker SHALL support both maximum age spellings, report current, stale and unannotated unit prices by source line, and reject invalid arguments and incomplete scans.

#### Scenario: Nearest verification

- **WHEN** several annotations are within three lines
- **THEN** use the nearest, preferring invalid or older evidence on a tie, and treat future or impossible dates as stale

#### Scenario: Advisory fees

- **WHEN** only unannotated claims or fee and tier references exist
- **THEN** retain a successful status and report the advisory counts

#### Scenario: Incomplete evidence

- **WHEN** an expected source is missing, unreadable or invalid UTF-8
- **THEN** exit nonzero without emitting a clean pricing report
