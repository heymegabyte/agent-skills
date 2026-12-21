## Purpose

Protect sensitive data and preserve trace context while distinguishing measurements, local records and collector acknowledgments. Identify estimates and unknown outcomes.

## ADDED Requirements

### Requirement: Serialized telemetry maintenance

Participating JSONL writers and maintainers SHALL acquire the same bounded reservation before opening a mutable file. Journal presence SHALL suppress subsequent legacy maintenance.

#### Scenario: Writer overlaps archive publication

- **WHEN** a writer arrives during publication
- **THEN** it writes to the active file after cleanup or reports failure without claiming success

#### Scenario: Invalid retention

- **WHEN** the retention count is fractional, nonpositive or unsafe
- **THEN** neither active nor archived records change

#### Scenario: Failed compaction

- **WHEN** a replacement cannot be published
- **THEN** the caller observes the failure and the original remains readable
