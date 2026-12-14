## ADDED Requirements

### Requirement: Verify intentional UI actions

The sweep SHALL check named controls, expected availability, observable transitions and image purpose.

#### Scenario: A button does nothing

- **WHEN** a click leaves the expected status unchanged
- **THEN** the sweep fails
