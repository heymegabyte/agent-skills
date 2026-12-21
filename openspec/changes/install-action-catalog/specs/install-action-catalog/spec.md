## Purpose

Install the action's own skill catalog predictably into a separate consumer workspace.

## ADDED Requirements

### Requirement: Complete installation

The action SHALL install every manifest skill with its resources and report the actual root skill count.

#### Scenario: A separate consumer

- **WHEN** a consumer without local skills selects the default inputs
- **THEN** all root and portable skills are discoverable and the supported tool instructions are present

#### Scenario: Tool selection and repeat installation

- **WHEN** installation repeats with one selected tool
- **THEN** other integrations are omitted and the consumer's existing instructions stay unchanged

### Requirement: Confined destinations

The action SHALL treat inputs as data and reject unsafe destinations or unknown tools.

#### Scenario: Invalid destination

- **WHEN** a target escapes the workspace, follows a symbolic link or conflicts with existing content
- **THEN** the action fails without overwriting the existing content
