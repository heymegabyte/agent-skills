## Purpose

Give users control over optional motion and stop animation work when the overlay closes or reduced motion is preferred.

## ADDED Requirements

### Requirement: Bound the lifetime of the optional animation

The overlay SHALL honor the feature flag, pause on request, avoid automatic motion under reduced motion and release resources on dismissal.

#### Scenario: The user prefers reduced motion

- **WHEN** the approved overlay opens
- **THEN** a static illustration appears without a running frame loop
