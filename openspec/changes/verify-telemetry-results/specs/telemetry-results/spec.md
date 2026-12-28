## Purpose

Preserve measured zeroes and distinguish missing telemetry from invalid values before reporting results or scheduling retries.

## ADDED Requirements

### Requirement: Report measured telemetry results

Local builders SHALL preserve zero, omit absent or pending cron durations, reject invalid timing and usage measurements, and validate retry counts before scheduling retries.

#### Scenario: Unmeasured cron run

- **WHEN** a run is in progress or has no duration
- **THEN** its check-in omits duration

#### Scenario: Invalid usage or count

- **WHEN** a negative or non-finite duration or a fractional attempt count is supplied
- **THEN** the builder rejects the measurement before serialization or scheduling

#### Scenario: Inconsistent fixture evidence

- **WHEN** offline observations disagree with the reported results
- **THEN** the associated check and overall report both fail
