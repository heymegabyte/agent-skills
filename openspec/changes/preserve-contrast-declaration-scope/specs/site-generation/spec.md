## Purpose

Generate accessible websites that protect visitor privacy. Verify public content, routes, assets and offline behavior through build evidence and rendered reviews.

## ADDED Requirements

### Requirement: Preserve contrast declaration scope

The static checker SHALL evaluate supported root aliases in their defining scope and withhold the large-text exemption when a winning font shorthand invalidates its evidence.

#### Scenario: Child shadowing

- **WHEN** a child changes a token used inside an inherited root alias
- **THEN** the inherited alias keeps its computed root value and local aliases use local values

#### Scenario: Shorthand after a large size

- **WHEN** a font shorthand wins over the size or weight needed for the large-text exception
- **THEN** report incomplete evidence for a threshold that depends on the unknown typography
