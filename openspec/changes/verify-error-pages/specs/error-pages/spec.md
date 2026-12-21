## Purpose

Preserve HTTP failure semantics for browsers and API clients while providing useful recovery instructions and accurate offline behavior.

## ADDED Requirements

### Requirement: Preserve server failure semantics

The error guide SHALL preserve 404, 500 and 503 responses, separate API and page output, omit HEAD bodies and reserve the offline page for failed public navigation requests.

#### Scenario: API during maintenance

- **WHEN** maintenance applies to an API route
- **THEN** the response carries status 503 and matching problem details with a retry hint only when known

#### Scenario: Missing page

- **WHEN** the server returns a branded 404
- **THEN** browser checks require both the exact wire status and the expected title, heading and recovery link
