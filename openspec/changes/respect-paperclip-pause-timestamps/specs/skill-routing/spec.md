## Purpose

Select relevant skills and their dependencies within budget using the request, project and session. Preserve permissions and evidence when handing off work.

## ADDED Requirements

### Requirement: Handoff checks cover pause timestamps and pressure evidence
The shared procedure SHALL prevent ambiguous availability or monitoring evidence from authorizing an assignment.

#### Scenario: Ready but paused
- **WHEN** company or agent pausedAt is populated
- **THEN** exclude the assignment even when the agent is idle, ready and has empty holds

#### Scenario: Missing pause field
- **WHEN** a required pause field is missing
- **THEN** withhold dispatch until verified

#### Scenario: Admission process failure
- **WHEN** the intake observer cannot verify host pressure
- **THEN** keep the observation unverified and do not infer a sync result
