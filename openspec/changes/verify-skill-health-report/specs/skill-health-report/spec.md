## Purpose

Report distinct triggers, estimated reading cost and observed skill use while distinguishing missing activity data from measured inactivity.

## ADDED Requirements

### Requirement: Report measured skill health

The report SHALL count distinct trigger phrases from validated YAML and estimate tokens per Markdown file using four Unicode code points per token, rounded up.

#### Scenario: A phrase contains punctuation

- **WHEN** a quoted phrase contains a comma and a second item repeats the phrase in uppercase
- **THEN** the report counts one trigger

#### Scenario: Input is invalid

- **WHEN** a skill has malformed trigger metadata
- **THEN** the report fails without emitting a misleading ranking

### Requirement: Preserve advisory output

The report SHALL aggregate matching activation aliases from JSON and JSON Lines and produce deterministic rankings in both output modes.

#### Scenario: Activation records are absent

- **WHEN** no matching activation is available
- **THEN** the skill has unknown activations and review flags alone do not fail CI
