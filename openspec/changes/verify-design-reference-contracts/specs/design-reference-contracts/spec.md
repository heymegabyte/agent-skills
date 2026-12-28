## Purpose

Keep design guidance executable by mapping policy roles to public package names and checking both themes for readable, state-aware controls.

## ADDED Requirements

### Requirement: Resolve shared components

The guide SHALL distinguish each default platform role from the actual package name and require public export verification.

#### Scenario: Resolve the editorial renderer

- **WHEN** an author selects a registry entry
- **THEN** the guide identifies its public subpath and requires checking the consumer version

### Requirement: Verify examples

The example SHALL keep disabled controls out of hover styling and provide readable semantic colors across both themes.

#### Scenario: Change the theme

- **WHEN** the light overrides replace the dark defaults
- **THEN** the checks cover text, controls, focus and enabled hover on all documented surfaces

#### Scenario: Broken alias

- **WHEN** a color references a missing or cyclic alias
- **THEN** verification fails before reporting contrast
