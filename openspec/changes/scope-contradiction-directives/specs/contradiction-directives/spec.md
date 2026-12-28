## Purpose

Make each reported pair traceable to the relevant directive in both source files.

## ADDED Requirements

### Requirement: Local directive evidence

The checker SHALL compare explicit clauses separately and retain the strongest evidence per pair of physical lines.

#### Scenario: Mixed instructions

- **WHEN** one rule enables public headers and disables private cookies
- **THEN** either opposing instruction is discoverable without assigning a single policy to the whole line

#### Scenario: Incidental mentions

- **WHEN** a tool appears in a fixture list followed by an unrelated credential statement
- **THEN** the tool does not become a preferred vendor

#### Scenario: Unclosed metadata

- **WHEN** a file opens frontmatter without its closing delimiter
- **THEN** the report fails with an input error
