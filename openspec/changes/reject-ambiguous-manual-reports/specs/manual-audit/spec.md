## Purpose

Bind the manual audit to the checked-out revision and require complete evidence for all five checks, including dedicated scanners.

## ADDED Requirements

### Requirement: Unambiguous report fields

The audit SHALL reject duplicate decoded names, nonstandard JSON numbers and noninteger summary counters before accepting evidence.

#### Scenario: Conflicting row status

- **WHEN** a report repeats a failed status under an equivalent escaped property name with a passing value
- **THEN** the audit fails without printing the report

#### Scenario: Fractional count

- **WHEN** an otherwise complete report supplies a fractional count that rounds to the expected integer
- **THEN** the audit fails even when the producer exits successfully
