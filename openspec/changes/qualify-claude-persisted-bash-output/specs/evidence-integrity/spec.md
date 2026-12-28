## ADDED Requirements

### Requirement: Claude retained output

Claude output verification SHALL distinguish displayed text from the persisted tool result.

#### Scenario: A shell command is eligible for filtering

- **WHEN** a shell command is eligible for filtering
- **THEN** compare the retained result with the expected filtered text and independently verify exact recovery
