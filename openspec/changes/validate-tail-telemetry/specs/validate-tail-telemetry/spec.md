## Purpose

Protect the accuracy and privacy of analytics points derived from structured agent traces.

## ADDED Requirements

### Requirement: Filter producer logs before writing analytics

The template SHALL select at most one valid summary per trace and write only approved fields within the dataset limits.

#### Scenario: Invalid or unrelated logs

- **WHEN** a trace lacks a valid structured summary with a bounded project identifier
- **THEN** it produces no analytics point and processing continues

#### Scenario: Structured metadata

- **WHEN** a later log contains valid labels and optional nonnegative finite metrics
- **THEN** the handler writes the first valid summary with the project index and stable columns
- **AND** excludes extra fields and private context

#### Scenario: Large batch

- **WHEN** more than 250 traces contain valid summaries in one invocation
- **THEN** the handler writes only the first 250 valid points
