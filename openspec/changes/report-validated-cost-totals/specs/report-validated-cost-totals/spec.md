## Purpose

Aggregate valid usage before rounding and separate incomplete activity from completed outcomes.

## ADDED Requirements

### Requirement: Aggregate valid usage before rounding and separate incomplete activity from completed outcomes.

The implementation SHALL aggregate valid usage before rounding and separate incomplete activity from completed outcomes.

#### Scenario: a project has pending work and fractional costs

- **WHEN** a project has pending work and fractional costs
- **THEN** keep the pending count while computing rates from completed runs and rounding totals once
