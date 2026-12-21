## Purpose

Give authors accurate source locations and complete diagnostics for instruction prose while excluding code examples from language checks.

## ADDED Requirements

### Requirement: Reliable instruction audits

The standalone audit SHALL report physical source positions, preserve its JSON fields and distinguish blocking filler or budget findings from advisory hedge matches.

#### Scenario: Size boundaries

- **WHEN** a file has exactly 200 non-fenced lines and at most 500 physical lines
- **THEN** it stays within budget with or without a final line terminator

#### Scenario: Examples and directives

- **WHEN** metadata, top-level fenced examples or inline code contain audit words or suppression syntax
- **THEN** only prose contributes language findings and actual line directives suppress only the requested checks

#### Scenario: Output completeness

- **WHEN** the report exceeds a pipe buffer
- **THEN** JSON remains complete even when CI returns a nonzero status

#### Scenario: Incomplete input

- **WHEN** an invalid flag is passed or there are no eligible rules
- **THEN** the tool reports the problem on stderr and exits with an operational error
