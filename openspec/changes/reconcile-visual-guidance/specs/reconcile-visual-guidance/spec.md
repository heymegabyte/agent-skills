## Purpose

Keep visual instructions usable across client environments while maintaining an accessible and truthful presentation.

## ADDED Requirements

### Requirement: Accessible progressive presentation

Visual rules SHALL keep core content and actions available without animation or dragging and SHALL preserve the provenance of documentary assets.

#### Scenario: Reduced motion or single-pointer interaction

- **WHEN** a person disables animation or cannot drag a comparison control
- **THEN** the final content remains visible and the comparison can be changed using a click or tap

#### Scenario: Image selection

- **WHEN** a real event or institution is represented
- **THEN** verify rights and provenance before selecting an accurate image and deliver a sized fallback
