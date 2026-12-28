## Purpose

Keep controls readable and stable when a visible state label changes.

## ADDED Requirements

### Requirement: Rendered label reservation

Button guidance SHALL require real label dimensions and accessible names across states.

#### Scenario: A shorter label is wider

- **WHEN** a proportional font renders a shorter label wider than a longer label
- **THEN** the guidance reserves enough space for both and verifies stable geometry

#### Scenario: Narrow translated layout

- **WHEN** a translation exceeds the available inline size
- **THEN** labels can wrap without clipping and only the active text supplies the accessible name
