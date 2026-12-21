## Purpose

Exercise the actual roster command and generated adapters offline so timeouts and incomplete reports cannot pass as successful delivery.

## ADDED Requirements

### Requirement: Verified roster fixture execution

The offline suite SHALL verify the exact roster invocation and fail if the controller loses supported statuses or presents unverified data as delivered.

#### Scenario: Argument boundary or state regression

- **WHEN** a controller combines two arguments or removes an accepted state
- **THEN** the corresponding positive fixture fails

#### Scenario: Timeout

- **WHEN** the synthetic roster command stalls
- **THEN** the test verifies that the command started, was terminated and returned only the expected unavailable report

### Requirement: Observable adjacent commands

The suite SHALL verify the behavior of generated Worker code and independent local reports.

#### Scenario: False success

- **WHEN** an adapter substitutes a dummy template, counts the wrong spool or emits an empty passing report
- **THEN** the corresponding offline check fails
