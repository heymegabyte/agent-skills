## Purpose

Keep manual clone report artifacts specific to the invocation that produced them.

## ADDED Requirements

### Requirement: Validated artifact selection

The manual workflow SHALL upload only the current validated report directory and SHALL withhold artifacts when validation fails.

#### Scenario: Another scan left files in the runner directory

- **WHEN** the wrapper validates a new clone report
- **THEN** the upload path names only that run and excludes prior results

#### Scenario: Scanner error or malformed report

- **WHEN** the scanner fails or report validation rejects its output
- **THEN** the step fails without exposing an artifact path and upload is skipped
