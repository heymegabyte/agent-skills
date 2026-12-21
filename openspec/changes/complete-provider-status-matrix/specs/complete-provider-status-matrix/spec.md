## Purpose

Keep response behavior consistent across generated provider packages.

## ADDED Requirements

### Requirement: complete-provider-status-matrix

The offline status matrix SHALL exercise every listed handler for all seven generated provider pairs.

#### Scenario: Verify generated inputs

- **WHEN** a simulated response is empty, successful or an HTTP error
- **THEN** the tool returns the expected payload and error flag without a live request
