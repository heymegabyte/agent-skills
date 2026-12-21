## Purpose

Retrieve approved editorial revisions through the selected renderer without invoking legacy publishing operations or mixing builds.

## ADDED Requirements

### Requirement: Load only selected renderer files

The readback adapter SHALL resolve optional renderer modules only for a valid render request, using exact filenames in a single selected workspace tree.

#### Scenario: Invalid citation

- **WHEN** a bibliography includes an invalid citation URL
- **THEN** the adapter refuses the citation before loading optional modules

#### Scenario: Partial distribution

- **WHEN** a built site entry exists and a required companion module is missing or invalid
- **THEN** the adapter identifies the failing built module and preserves the cause without mixing source files into the render

#### Scenario: Source checkout

- **WHEN** the built site entry is absent and the required TypeScript source exists
- **THEN** the adapter loads the source module on demand

#### Scenario: CLI refusal

- **WHEN** the retired command is invoked directly
- **THEN** it exits with status 78 before any optional renderer code runs
