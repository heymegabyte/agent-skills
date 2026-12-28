## Purpose

Make navigation, feedback and overlays predictable across input methods while respecting reduced motion and restoring focus.

## ADDED Requirements

### Requirement: Observable component behavior

Design guidance SHALL define expected outcomes for accessible navigation, interactive content, responsive layouts, form feedback and modal restoration.

#### Scenario: A linked image is inside a gallery

- **WHEN** the user activates an ordinary link to another destination
- **THEN** the link retains navigation and the gallery stays closed

#### Scenario: A dialog closes after scrolling

- **WHEN** the last overlay releases its lock on the same page
- **THEN** focus and scroll return without clearing unrelated styles

### Requirement: Optional motion

The motion guide SHALL preserve resting content and bound decorative entrance timing.

#### Scenario: A long list is inserted

- **WHEN** many items share the standard entrance duration
- **THEN** the last entrance ends within 600 ms and reduced motion skips the sequence
