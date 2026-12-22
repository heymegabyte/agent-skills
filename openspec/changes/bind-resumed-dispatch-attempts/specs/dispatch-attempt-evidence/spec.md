## Purpose

Keep delayed workers and stale clocks from completing or replaying the wrong assignment.

## ADDED Requirements

### Requirement: Current attempt ownership

The coordinator SHALL reject an absent attempt on retries and any supplied attempt that differs from the running assignment.

#### Scenario: Same worker after a stall

- **WHEN** the worker receives the same dispatch again and its prior completion arrives
- **THEN** the stale report leaves the retry running and the current report can complete it

### Requirement: Recovery time

The coordinator SHALL reject a resume earlier than a saved dispatch heartbeat or completion and require safe positive stall thresholds.

#### Scenario: Resume clock behind a receipt

- **WHEN** a saved completion is later than the requested resume time
- **THEN** the coordinator leaves the file unchanged and can reuse the receipt at the recorded time
