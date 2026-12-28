## Purpose

Verify runner readiness and worker outcomes so operators can resume incomplete work, reconcile uncertain results and safely retire disposable resources.

## ADDED Requirements

### Requirement: Unambiguous RTK measurement inputs

The metrics collector SHALL exclude JSON objects with repeated field names or nonfinite numeric values from reported measurements.

#### Scenario: Ambiguous aggregate

- **WHEN** a fleet record or telemetry journal payload contains a repeated key or nonfinite number
- **THEN** the collector fails without printing partial totals or private input values

#### Scenario: Conflicting command or message evidence

- **WHEN** a transcript line contains conflicting fields alongside valid neighboring lines
- **THEN** the malformed line contributes no command or usage and the valid lines retain their existing interpretation
