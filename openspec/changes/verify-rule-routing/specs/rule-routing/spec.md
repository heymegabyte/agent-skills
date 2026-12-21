## Purpose

Select guidance from explicit task phrases while avoiding incidental matches and keeping the historical changelog out of routing.

## ADDED Requirements

### Requirement: Explicit rule discovery

The local router SHALL recognize distinct task-specific phrases for eight previously untriggered rules while leaving the historical changelog untriggered.

#### Scenario: Recognized task

- **WHEN** a prompt uses a declared task phrase in mixed case with punctuation
- **THEN** the corresponding rule matches once and no other member of the eight matches

#### Scenario: General prompt

- **WHEN** a prompt contains only incidental words or an embedded alphanumeric substring
- **THEN** it does not select one of these rules by phrase
