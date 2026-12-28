## Purpose

Validate the opened file and distinguish provider failure from missing configuration.

## ADDED Requirements

### Requirement: Validate the opened file and distinguish provider failure from missing configuration.

The implementation SHALL validate the opened file and distinguish provider failure from missing configuration.

#### Scenario: the selected configuration is a link or a response has an invalid value

- **WHEN** the selected configuration is a link or a response has an invalid value
- **THEN** stop before returning any local fallback or private diagnostic content
