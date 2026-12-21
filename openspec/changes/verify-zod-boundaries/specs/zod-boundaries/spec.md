## Purpose

Validate JSON bodies and repeated query parameters consistently across Node and Workers while retaining typed errors without leaking request data.

## ADDED Requirements

### Requirement: Validate complete request inputs

The template SHALL parse JSON and query strings deterministically, validate asynchronous request schemas and expose typed failures in Node 24 and Workers-compatible code.

#### Scenario: Repeated parameters

- **WHEN** a parameter occurs more than once
- **THEN** both full-query and selected-key validation see all values in order

#### Scenario: Invalid JSON

- **WHEN** an expected JSON body cannot be decoded
- **THEN** the caller receives a request validation error with a genuine ZodError cause

### Requirement: Limit diagnostics

The template SHALL preserve the original schema failure while omitting arbitrary issue messages from helper logs and public error text.

#### Scenario: A custom error contains input

- **WHEN** a schema includes an input value in a custom issue
- **THEN** the helper diagnostic excludes that value and the original issue remains available for explicit inspection
