## Purpose

Keep content readable and controls reachable across themes, narrow layouts and reduced motion settings.

## ADDED Requirements

### Requirement: Safe progressive enhancement

Design and motion examples SHALL preserve readable content, focus and operability across supported themes and motion preferences.

#### Scenario: Reduced motion

- **WHEN** a visitor requests reduced motion
- **THEN** content remains visible without decorative motion or delayed input

#### Scenario: Responsive layout

- **WHEN** the example renders at the six house widths and the reflow width
- **THEN** the page fits horizontally and interactive content remains keyboard reachable

#### Scenario: Theme switch

- **WHEN** a visitor selects either theme
- **THEN** semantic text, action and focus colors adapt without duplicating literal palettes in TypeScript
