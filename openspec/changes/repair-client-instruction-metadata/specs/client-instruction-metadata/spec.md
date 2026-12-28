## Purpose

Keep client labels and selection metadata accurate across instruction formats.

## ADDED Requirements

### Requirement: Preserve client identity

The compatibility files SHALL identify the client assigned to each path.

#### Scenario: Reused Cursor guidance

- **WHEN** the stack and rules are shared between clients
- **THEN** the Cline and Windsurf headings still name the correct clients

### Requirement: Provide native selection fields

The client files SHALL provide the metadata needed for steering, skill identification and recipe loading.

#### Scenario: Automatic steering

- **WHEN** a Kiro client reads the auto steering header
- **THEN** the header includes a name and a description of when to apply the guidance

#### Scenario: Devin project skill

- **WHEN** a reader resolves the skill
- **THEN** its name matches its parent directory

#### Scenario: Goose recipe

- **WHEN** Goose reads the recipe
- **THEN** the title and description are present and the instructions identify the three repository references
