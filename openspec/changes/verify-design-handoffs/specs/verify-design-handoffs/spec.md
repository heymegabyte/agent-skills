## Purpose

Keep design guidance executable against the selected component library and require observable evidence before reporting success.

## ADDED Requirements

### Requirement: Verify design handoffs

The profiles SHALL identify their authority, source contracts, failure recovery and verification limits.

#### Scenario: Component and motion review

- **WHEN** a designer verifies a component or transition
- **THEN** the designer records applicable states, accessibility results, reduced motion and missing evidence

#### Scenario: Homepage generation

- **WHEN** the consumer requests a homepage blueprint
- **THEN** the designer checks the installed builder and rejects unsupported slots before population

#### Scenario: Navigation migration

- **WHEN** a route changes
- **THEN** the designer verifies redirect intent, canonical signals, keyboard access and missing-page behavior
