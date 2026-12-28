## Purpose

Track which engineering principles remain supported by current evidence without rewriting historical milestones.

## ADDED Requirements

### Requirement: Doctrine continuity

The audit SHALL pin historical inputs and report distinct current evidence for each principle without editing milestones.

#### Scenario: Archived totals

- **WHEN** all three snapshots are read
- **THEN** the original 29, 30 and 37 present entries reconcile and the first snapshot reports working backwards as a gain

#### Scenario: Evidence lost

- **WHEN** a mapped document disappears or loses its identifying passage
- **THEN** the gate fails with a specific lost or degraded result

#### Scenario: Changed baseline

- **WHEN** an archived snapshot changes or is absent
- **THEN** return an input error before emitting a passing report
