## Purpose

Deliver prompt text intact through standard input while keeping it out of process arguments and failure diagnostics.

## ADDED Requirements

### Requirement: Protect native prompt intake

The native prompt adapter SHALL pass the prompt over standard input and SHALL keep request text out of process arguments and error diagnostics.

#### Scenario: Valid input

- **WHEN** the prompt resembles a CLI option or contains Unicode
- **THEN** the router receives the original UTF-8 prompt through stdin and the hook returns context

#### Scenario: Rejected input or failed child

- **WHEN** the hook receives malformed bytes or a subprocess fails
- **THEN** the hook reports a nonzero status without exposing the request
