## Purpose

Keep effort estimates consistent across entry points so routine scheduling hints cannot displace deep analysis or visual review.

## ADDED Requirements

### Requirement: Consistent effort precedence

Both entry points SHALL return identical effort plans. Deep work and visual inspection SHALL take priority over routine scheduling hints.

#### Scenario: Scheduled deep work

- **WHEN** a routine trigger or throughput flag accompanies a deep marker or a prompt longer than 64000 UTF-16 code units
- **THEN** the plan retains the deep budget and frontier priority

#### Scenario: Mixed visual request

- **WHEN** a visual review also mentions formatting
- **THEN** Gemini remains the recommendation with frontier priority

#### Scenario: Routine maintenance

- **WHEN** a short routine prompt has no protected signals
- **THEN** it keeps the fast budget
