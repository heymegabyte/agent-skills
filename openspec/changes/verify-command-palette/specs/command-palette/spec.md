## ADDED Requirements

### Requirement: Verify keyboard command selection

The palette SHALL resolve actual commands, expose the active result and restore focus without consuming ordinary editing keys.

#### Scenario: A filter has no matches

- **WHEN** Enter is pressed with no active option
- **THEN** no command runs
