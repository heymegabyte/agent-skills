## Purpose

Let an operator verify that a specific application release answers on its intended origin.

## ADDED Requirements

### Requirement: Verify the intended revision

Revision mode SHALL require direct HTTPS success from an HTML page and a same-origin JSON health endpoint with a positive health signal and the exact revision.

#### Scenario: Incorrect release evidence

- **WHEN** the endpoint redirects, serves HTML, returns an error or reports a different revision
- **THEN** verification fails without printing the response body

#### Scenario: Diagnostic compatibility

- **WHEN** a caller checks an expected error status without a revision
- **THEN** basic status verification remains available

### Requirement: Protect credentials and deployment scope

The release guides SHALL specify scoped authentication and separate preview evidence from production.

#### Scenario: Pending delegation

- **WHEN** only a temporary origin works
- **THEN** the production result remains unverified
