## Purpose

Generate readable route identifiers that fit the length limit even after collision handling and ship the utility with the template.

## ADDED Requirements

### Requirement: Bounded slug generation

The generator SHALL preserve a complete final word at the limit, reject invalid limits and separators, and honor the numeric policy on the finished value.

#### Scenario: Exact boundary

- **WHEN** a separator follows the last permitted character
- **THEN** the last complete word remains present

#### Scenario: Numeric prefix

- **WHEN** truncation leaves only digits with the default policy
- **THEN** the result includes a letter and fits the budget

#### Scenario: Custom punctuation

- **WHEN** the caller uses a supported separator
- **THEN** separators appear only between tokens

### Requirement: Valid default route identifiers

The validator SHALL enforce the documented 60 character ceiling and the collision resolver SHALL preserve it for valid input.

#### Scenario: Growing counter

- **WHEN** an occupied 60 character slug has numbered variants through nine
- **THEN** the resolver makes room for the next available suffix before testing membership

### Requirement: Packaged slug source

The package SHALL include the standalone slug utility in its published template files.

#### Scenario: Package assembly

- **WHEN** the slug module is absent from the archive
- **THEN** the package closure check fails
