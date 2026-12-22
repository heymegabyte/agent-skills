## Purpose

Ensure generated and published clients use the intended resource path before dispatch.

## ADDED Requirements

### Requirement: Validate every path substitution

A typed client SHALL validate every path substitution before sending a request and preserve valid identifiers as individual encoded components.

#### Scenario: Invalid identifier in a multi-parameter operation

- **WHEN** any identifier is absent, blank, a dot segment or malformed Unicode
- **THEN** the call rejects and the transport receives no request

#### Scenario: Valid identifier contains reserved characters

- **WHEN** an identifier contains a slash, a query delimiter or a Unicode character
- **THEN** it is encoded once and body and query handling remain unchanged
