## ADDED Requirements

### Requirement: Destination ownership

Fleet synchronization SHALL inspect unpublished work in the destination before replacing content.

#### Scenario: The initiating source is clean but the destination has pending edits

- **WHEN** the initiating source is clean but the destination has pending edits
- **THEN** preserve those edits and report the destination conflict without overwriting it
