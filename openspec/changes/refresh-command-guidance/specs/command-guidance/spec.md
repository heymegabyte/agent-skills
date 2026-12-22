## Purpose

Keep manual agent commands within the requested scope and make retrospective evidence reproducible.

## ADDED Requirements

### Requirement: Manual command boundaries

Commands SHALL distinguish suggested actions, authorized writes and verified results.

#### Scenario: An update shares a checkout with unrelated work

- **WHEN** an agent records a reusable lesson
- **THEN** only reviewed paths are included and the remote revision is verified separately

### Requirement: Time-bound history

The retrospective SHALL use one first-parent time range for commits and file statistics.

#### Scenario: Only an old commit created a file

- **WHEN** that file is edited within the selected window
- **THEN** its earlier creation is absent and its current changes are counted

#### Scenario: An existing report is selected

- **WHEN** the requested destination already exists
- **THEN** the command fails without changing it
