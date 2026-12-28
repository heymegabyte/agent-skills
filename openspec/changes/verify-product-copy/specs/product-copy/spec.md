## Purpose

Tell users when work is pending or uncertain and require all values needed to render accurate product messages.

## ADDED Requirements

### Requirement: Explain the actual product outcome

The guide SHALL distinguish queued work from completed saves and render the complete dictionary with explicit template inputs.

#### Scenario: Save accepted for later processing

- **WHEN** a save is queued or its outcome is uncertain
- **THEN** the message avoids claiming success or inviting an immediate duplicate submission

#### Scenario: Template needs a display name

- **WHEN** a caller supplies the member name or omits it
- **THEN** the formatter preserves supplied text literally and rejects missing values
