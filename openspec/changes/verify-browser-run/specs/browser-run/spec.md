## Purpose

Prevent failed or mismatched renders from reaching publication and release dedicated browsers after every attempt.

## ADDED Requirements

### Requirement: Render only verified artifacts

The guide SHALL reject failed or mismatched responses and close each dedicated browser even when navigation fails.

#### Scenario: Provider throttles a render

- **WHEN** the provider sends a 429 response
- **THEN** no artifact is returned for publication
