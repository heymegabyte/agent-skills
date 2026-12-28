## Purpose

Help maintainers spot overlapping rule prose while excluding examples and metadata from similarity scores.

## ADDED Requirements

### Requirement: Advisory rule comparison

The audit SHALL compare distinct three-word sets from rule prose at the inclusive 0.03 Jaccard threshold and preserve complete advisory output.

#### Scenario: Shared metadata or fenced code

- **WHEN** different rules share only leading metadata or a top-level fenced example
- **THEN** the shared block contributes no shingles

#### Scenario: Equivalent Unicode

- **WHEN** words use different case and canonical representations
- **THEN** they produce the same shingles

#### Scenario: Large redirected report

- **WHEN** a client reads the JSON through a pipe
- **THEN** the count matches the complete records and findings alone exit successfully
