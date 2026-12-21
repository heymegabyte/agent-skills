## Purpose

Protect sensitive data and preserve trace context while distinguishing measurements, local records and collector acknowledgments. Identify estimates and unknown outcomes.

## ADDED Requirements

### Requirement: Local contract checks identify their scope

Telemetry SHALL distinguish offline fixture results from observed fleet state and preserve unknown measurements.

#### Scenario: No observations

- **WHEN** a caller runs local checks without fleet observations
- **THEN** fleet totals remain unknown and the result explicitly disclaims live verification and Promptfoo execution

#### Scenario: Custom attributes conflict with controlled fields

- **WHEN** a caller supplies custom attributes with reserved names
- **THEN** consent and built-in trace measurements retain their trusted values
