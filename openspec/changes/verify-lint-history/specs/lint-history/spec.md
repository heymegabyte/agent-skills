## Purpose

Help maintainers identify recurring lint violations through local reports and review proposed rule changes before activation.

## ADDED Requirements

### Requirement: Local lint review

The lint command SHALL report recurring rule IDs from direct regular logs modified during the preceding 30 days, with local review artifacts only.

#### Scenario: No recurring findings

- **WHEN** no eligible ID reaches three hits
- **THEN** JSON contains an empty list and zero total without artifacts or provider calls

#### Scenario: Concurrent findings

- **WHEN** multiple callers identify the same recurring violations
- **THEN** each receives an independent review file and consistent ID counts

#### Scenario: Optional draft

- **WHEN** the caller requests a draft and validation fails
- **THEN** report the retained invalid path and leave active rules unchanged
