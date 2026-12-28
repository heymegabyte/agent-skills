## Purpose

Require complete local tracing configuration and evaluate only valid SLO evidence at inclusive thresholds.

## ADDED Requirements

### Requirement: Require complete local tracing configuration and evaluate only valid SLO evidence at inclusive thresholds.

The implementation SHALL require complete local tracing configuration and evaluate only valid SLO evidence at inclusive thresholds.

#### Scenario: the policy targets 99 percent and 14 of 100 fast observations fail

- **WHEN** the policy targets 99 percent and 14 of 100 fast observations fail
- **THEN** open an incident at a fast burn threshold of 14.
