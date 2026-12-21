## Purpose

Keep date parsing, local display and elapsed-time calculations predictable across invalid calendar inputs and time zone transitions.

## ADDED Requirements

### Requirement: Portable date utilities

The template SHALL preserve its public functions, validate the input calendar before applying offsets and support declared style combinations.

#### Scenario: Calendar and offset

- **WHEN** ISO, US or supported email dates name nonexistent calendar days or mismatched weekdays
- **THEN** report an invalid date even when a JavaScript runtime could normalize the input

#### Scenario: Local display

- **WHEN** the caller specifies one style with time enabled and a target time zone
- **THEN** format in that zone using compatible date and time fields

#### Scenario: Elapsed durations

- **WHEN** a duration crosses a month or daylight saving boundary
- **THEN** preserve native UTC arithmetic, never mutate the original, reject overflow and round signed elapsed times symmetrically
