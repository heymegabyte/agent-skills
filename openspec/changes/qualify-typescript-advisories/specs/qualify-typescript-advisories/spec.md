## Purpose

Keep local advisory checks reproducible and specific.

## ADDED Requirements

### Requirement: Match executable declarations

The rules SHALL ignore quoted samples while detecting nested parse expressions and build ordinals in declarations.

#### Scenario: Nested expression

- **WHEN** a developer asserts a tree type on JSON parsed from a function result
- **THEN** the tree warning matches the parse expression

#### Scenario: Quoted documentation

- **WHEN** a string contains example source
- **THEN** neither declaration rule reports the string as executable source

### Requirement: Complete inventory

The runner SHALL fail for missing or ambiguous fixture pairs and propagate engine failures.

#### Scenario: Unpaired rule

- **WHEN** a new YAML rule has no fixture
- **THEN** verification fails before reporting success
