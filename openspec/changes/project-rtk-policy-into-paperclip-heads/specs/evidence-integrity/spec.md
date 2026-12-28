## ADDED Requirements

### Requirement: Paperclip policy projection

Policy projection SHALL preserve agent-specific instructions outside the owned region.

#### Scenario: A managed worker entry is updated

- **WHEN** a managed worker entry is updated
- **THEN** compare the projected block with its expected digest and verify the surrounding brief remains intact
