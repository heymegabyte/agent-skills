## Purpose

Keep hook decisions independent of an optional stream marker.

## ADDED Requirements

### Requirement: Normalize marked hook input

The classifier SHALL produce identical decisions for a JSON payload with or without one leading byte order mark.

#### Scenario: Incidental metadata

- **WHEN** a marked hook contains a rename task and a payment session identifier
- **THEN** only the rename task contributes to the effort decision

#### Scenario: Interior marker

- **WHEN** the marker is part of a JSON string value
- **THEN** its presence is preserved in the text length
